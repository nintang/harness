// Harness — multi-webview launcher for AI services with a broadcast feature.
//
// The React frontend lives in the main WebviewWindow (label: "main"). For
// each AI service we create a *child* webview inside that same window, loaded
// with the service's URL. Only one child is visible at a time: the active one
// is resized to fill the content pane (window minus the sidebar); the rest
// are shrunk to 0x0. This keeps every service alive in memory with its
// logins, scroll position, and open conversation preserved across switches.
//
// The "broadcast" feature lets the user type one prompt in the React hub
// page and send it to every AI at once. It works by injecting a short JS
// snippet into each service's webview that types into the page's own prompt
// input and clicks the page's own send button — much like Playwright would.

use std::sync::Mutex;

use serde::Deserialize;
use tauri::{
    webview::WebviewBuilder, LogicalPosition, LogicalSize, Manager, Url, WebviewUrl,
};

#[cfg(debug_assertions)]
mod dev_bridge;

/// Default width of the expanded sidebar in CSS pixels.
/// Must match SIDEBAR_WIDTH in src/services.ts.
const DEFAULT_SIDEBAR_WIDTH: f64 = 220.0;

/// Height of the nav bar at the top of the content pane (holds the
/// Back/Forward/Reload buttons for the active service). Reserved even when
/// the Chat page is active so layout stays stable across sidebar switches.
/// Must match NAV_BAR_HEIGHT in src/App.css.
const NAV_BAR_HEIGHT: f64 = 36.0;

/// Label Tauri assigns to the default window / shell webview.
/// We must never resize this one — it hosts the React UI.
const MAIN_LABEL: &str = "main";

#[derive(Debug, Deserialize)]
struct ServiceInit {
    id: String,
    url: String,
}

/// Runtime state shared across commands.
struct AppState {
    /// Currently visible item id. May be a service id OR a non-service id
    /// like "broadcast" — the latter means "hide every service webview".
    active: Mutex<Option<String>>,
    /// Ids of every service webview that has been created.
    service_ids: Mutex<Vec<String>>,
    /// Current sidebar width in CSS pixels. Mutable because the sidebar can
    /// collapse/expand at runtime; every reposition uses this value.
    sidebar_width: Mutex<f64>,
}

// === commands ============================================================

/// Update the sidebar width. Called by React whenever the user collapses or
/// expands the sidebar. Does not re-fit the active webview; call
/// `resize_active` after this for that.
#[tauri::command]
fn set_sidebar_width(app: tauri::AppHandle, width: f64) -> Result<(), String> {
    let state = app.state::<AppState>();
    *state
        .sidebar_width
        .lock()
        .map_err(|e| format!("sidebar_width lock poisoned: {e}"))? = width.max(0.0);
    Ok(())
}

/// Create one child webview per service, all positioned in the content pane.
/// All start at full size so they load immediately; `show_service` is then
/// called by the frontend to reveal the chosen one and hide the rest.
#[tauri::command]
async fn init_services(
    app: tauri::AppHandle,
    services: Vec<ServiceInit>,
) -> Result<(), String> {
    let window = app
        .get_window(MAIN_LABEL)
        .ok_or_else(|| format!("window '{}' not found", MAIN_LABEL))?;

    let sidebar_width = current_sidebar_width(&app)?;
    let (content_w, content_h) = content_pane_size(&window, sidebar_width)?;

    let state = app.state::<AppState>();
    let mut ids = state
        .service_ids
        .lock()
        .map_err(|e| format!("service_ids lock poisoned: {e}"))?;

    for service in services {
        // Skip if this service was already initialised (dev-mode hot reload).
        if app.webviews().contains_key(&service.id) {
            continue;
        }

        let url: Url = service
            .url
            .parse()
            .map_err(|e| format!("invalid url {}: {e}", service.url))?;

        let builder = WebviewBuilder::new(service.id.as_str(), WebviewUrl::External(url))
            .zoom_hotkeys_enabled(true)
            .initialization_script(INIT_SCRIPT);

        window
            .add_child(
                builder,
                LogicalPosition::new(sidebar_width, NAV_BAR_HEIGHT),
                LogicalSize::new(content_w, content_h),
            )
            .map_err(|e| format!("add_child({}) failed: {e}", service.id))?;

        ids.push(service.id);
    }

    Ok(())
}

/// Make the given item active. If `id` is a service id, that service fills
/// the content pane and all others are hidden. If `id` is anything else
/// (e.g. "broadcast"), every service webview is hidden so the React UI
/// beneath is visible.
#[tauri::command]
async fn show_service(app: tauri::AppHandle, id: String) -> Result<(), String> {
    position_active(&app, &id)?;

    let state = app.state::<AppState>();
    *state
        .active
        .lock()
        .map_err(|e| format!("active lock poisoned: {e}"))? = Some(id);
    Ok(())
}

/// Re-fit the active service to the current window / sidebar size. Called by
/// the frontend on window resize and after the sidebar toggles.
#[tauri::command]
async fn resize_active(app: tauri::AppHandle) -> Result<(), String> {
    let active: Option<String> = {
        let state = app.state::<AppState>();
        let guard = state
            .active
            .lock()
            .map_err(|e| format!("active lock poisoned: {e}"))?;
        guard.clone()
    };

    if let Some(id) = active {
        position_active(&app, &id)?;
    }
    Ok(())
}

/// Broadcast a prompt to a chosen subset of AI services. Each service's
/// injected `harness:send` listener picks up the event, types the prompt,
/// clicks send, and begins observing for the streaming response.
#[tauri::command]
fn send_to_services(
    app: tauri::AppHandle,
    turn_id: String,
    prompt: String,
    services: Vec<String>,
) -> Result<(), String> {
    use tauri::Emitter;
    for service_id in services {
        let payload = serde_json::json!({
            "target": service_id,
            "turnId": turn_id,
            "prompt": prompt,
        });
        app.emit_to(service_id.as_str(), "harness:send", payload)
            .map_err(|e| format!("emit_to({service_id}) failed: {e}"))?;
    }
    Ok(())
}

/// Drive a service webview's navigation history: back / forward / reload.
/// Uses `webview.eval` with `history.back()` etc. so we don't depend on
/// wry-specific APIs that aren't re-exported by Tauri 2 yet.
#[tauri::command]
fn service_nav(app: tauri::AppHandle, id: String, action: String) -> Result<(), String> {
    let webview = app
        .get_webview(&id)
        .ok_or_else(|| format!("webview '{id}' not found"))?;
    let js = match action.as_str() {
        "back" => "history.back()",
        "forward" => "history.forward()",
        "reload" => "location.reload()",
        other => return Err(format!("unknown nav action: {other}")),
    };
    webview
        .eval(js)
        .map_err(|e| format!("eval failed for {id}/{action}: {e}"))
}

/// Per-service "new chat" URL. Hitting these forces a full document load
/// (not an SPA route change), which wipes the in-page React/Redux state
/// each AI uses to track conversation history — the simplest reliable way
/// to make them forget the prior turns.
fn new_chat_url(id: &str) -> Option<&'static str> {
    match id {
        "chatgpt" => Some("https://chatgpt.com/"),
        "claude" => Some("https://claude.ai/new"),
        "gemini" => Some("https://gemini.google.com/app"),
        _ => None,
    }
}

/// Reset the in-page chat session for each of the supplied service ids by
/// navigating its webview to a fresh-chat URL. Used by the Chat UI's
/// "New chat" button so clicking it nukes context everywhere, not just in
/// our own turn list.
#[tauri::command]
fn reset_service_chats(app: tauri::AppHandle, services: Vec<String>) -> Result<(), String> {
    for id in &services {
        let Some(url) = new_chat_url(id) else {
            return Err(format!("no new-chat URL for service '{id}'"));
        };
        let Some(webview) = app.get_webview(id) else {
            // Webview missing — log but don't fail the whole reset; the
            // user might have closed/recreated one of them.
            eprintln!("[harness] reset_service_chats: webview '{id}' not found");
            continue;
        };
        // Setting location.href forces a hard navigation and wipes
        // any pushState-driven SPA state the AI keeps in memory.
        let js = format!("window.location.href = {url:?}");
        webview
            .eval(&js)
            .map_err(|e| format!("eval failed for {id} reset: {e}"))?;
    }
    Ok(())
}

// === helpers =============================================================

fn current_sidebar_width(app: &tauri::AppHandle) -> Result<f64, String> {
    let state = app.state::<AppState>();
    let guard = state
        .sidebar_width
        .lock()
        .map_err(|e| format!("sidebar_width lock poisoned: {e}"))?;
    Ok(*guard)
}

/// Compute the logical (CSS-pixel) size of the content pane available to a
/// service webview: the window's inner size minus the sidebar on the left
/// and the nav bar on the top.
fn content_pane_size(
    window: &tauri::Window,
    sidebar_width: f64,
) -> Result<(f64, f64), String> {
    let size = window
        .inner_size()
        .map_err(|e| format!("inner_size failed: {e}"))?;
    let scale = window
        .scale_factor()
        .map_err(|e| format!("scale_factor failed: {e}"))?;

    let width = (size.width as f64 / scale) - sidebar_width;
    let height = (size.height as f64 / scale) - NAV_BAR_HEIGHT;
    Ok((width.max(0.0), height.max(0.0)))
}

/// Reposition every service webview: the target gets the content pane, the
/// rest get 0x0. If `target_id` matches no service (e.g. "broadcast"), every
/// service is hidden.
fn position_active(app: &tauri::AppHandle, target_id: &str) -> Result<(), String> {
    let window = app
        .get_window(MAIN_LABEL)
        .ok_or_else(|| format!("window '{}' not found", MAIN_LABEL))?;

    let sidebar_width = current_sidebar_width(app)?;
    let (content_w, content_h) = content_pane_size(&window, sidebar_width)?;

    let state = app.state::<AppState>();
    let service_ids = state
        .service_ids
        .lock()
        .map_err(|e| format!("service_ids lock poisoned: {e}"))?;

    for id in service_ids.iter() {
        let Some(webview) = app.get_webview(id) else {
            continue;
        };

        if id == target_id {
            webview
                .set_position(LogicalPosition::new(sidebar_width, NAV_BAR_HEIGHT))
                .map_err(|e| format!("set_position({id}) failed: {e}"))?;
            webview
                .set_size(LogicalSize::new(content_w, content_h))
                .map_err(|e| format!("set_size({id}) failed: {e}"))?;
        } else {
            webview
                .set_size(LogicalSize::new(0.0, 0.0))
                .map_err(|e| format!("set_size(hide {id}) failed: {e}"))?;
        }
    }

    Ok(())
}

/// Bootstrap script injected into every service webview on every page load
/// via `WebviewBuilder::initialization_script`. It does two jobs in Step 1:
///
///   1. Announces itself with a `harness:hello` event (smoke-test that IPC
///      from external origins back to Rust/React is wired correctly).
///   2. Detects whether the user is signed in to the service and emits a
///      `harness:auth-status` event with the result. "Signed in" = the
///      service's prompt input element is present in the DOM within a
///      grace period after load. The React side blocks the Chat page
///      behind a sign-in gate until every service reports signed_in.
///
/// Step 2 will extend this script to also receive `harness:send` events
/// and run the full per-service MutationObserver that streams responses
/// back via `harness:response`.
const INIT_SCRIPT: &str = r##"
(function () {
  // Only run in the top frame, not inside ads/analytics iframes.
  if (window.top !== window) return;

  var host = location.hostname;
  console.log("[harness] init script on", host, location.pathname);

  // --- Per-service config ------------------------------------------------
  // inputSel: prompt textarea/editor (signed-in indicator).
  // sendSel: button that submits the message.
  // assistantSel: container element for each streamed assistant response.
  // doneCheck: () => boolean, returns true once streaming has finished.
  // These selectors are best-effort and will need tuning; the dev bridge
  // lets you run `hdev eval chatgpt 'document.querySelector(...)'` to
  // validate them live.
  var CHATGPT = {
    id: "chatgpt",
    match: function (h) { return h === "chatgpt.com" || h === "chat.openai.com"; },
    inputSel: "#prompt-textarea",
    sendSel: 'button[data-testid="send-button"]',
    assistantSel: '[data-message-author-role="assistant"]',
    doneCheck: function () {
      // Streaming is done when the stop button disappears.
      return !document.querySelector('button[data-testid="stop-button"]')
          && !document.querySelector('button[aria-label*="Stop"]');
    },
  };
  var CLAUDE = {
    id: "claude",
    match: function (h) { return h === "claude.ai" || h.endsWith(".claude.ai"); },
    inputSel: 'div[contenteditable="true"].ProseMirror',
    sendSel: 'button[aria-label="Send message"]',
    assistantSel: '.font-claude-message, [data-is-streaming]',
    doneCheck: function () {
      // Streaming attribute gone, or send button re-enabled.
      var streaming = document.querySelector('[data-is-streaming="true"]');
      if (streaming) return false;
      var stopBtn = document.querySelector('button[aria-label*="Stop"]');
      return !stopBtn;
    },
  };
  var GEMINI = {
    id: "gemini",
    match: function (h) { return h === "gemini.google.com"; },
    inputSel: 'rich-textarea .ql-editor[contenteditable="true"]',
    sendSel: 'button[aria-label="Send message"], button.send-button',
    assistantSel: 'message-content .markdown, model-response',
    doneCheck: function () {
      // Regenerate / thumbs-up buttons appear when generation is complete.
      return !!document.querySelector('[data-test-id="regenerate-button"], [aria-label*="Regenerate"]')
          || !document.querySelector('[aria-label*="Stop"]');
    },
  };
  var SERVICES = [CHATGPT, CLAUDE, GEMINI];

  // --- Known login redirects: if we're on one of these, the matching --- //
  //     service is definitely signed out.
  var LOGIN_HOSTS = {
    "accounts.google.com": "gemini",
    "auth.openai.com": "chatgpt",
    "login.claude.ai": "claude",
  };

  var svc = null;
  for (var i = 0; i < SERVICES.length; i++) {
    if (SERVICES[i].match(host)) { svc = SERVICES[i]; break; }
  }
  var loginRedirectFor = LOGIN_HOSTS[host];

  // --- Wait for the Tauri IPC shim to appear, then run announceFns. ------
  function onTauriReady(cb) {
    if (window.__TAURI__ && window.__TAURI__.event) return cb();
    var t0 = Date.now();
    var poll = setInterval(function () {
      if (window.__TAURI__ && window.__TAURI__.event) {
        clearInterval(poll);
        cb();
      } else if (Date.now() - t0 > 3000) {
        clearInterval(poll);
        console.warn("[harness] window.__TAURI__.event never appeared");
      }
    }, 50);
  }

  function emit(name, payload) {
    try {
      window.__TAURI__.event.emit(name, payload);
    } catch (err) {
      console.warn("[harness] emit(" + name + ") failed:", err);
    }
  }

  // --- Dev bridge helpers --------------------------------------------------
  // Installed once per page load. Mirrors console output and responds to
  // eval requests from the Rust dev bridge.
  function safeSerialize(v, depth) {
    depth = depth || 0;
    if (depth > 3) return "[deep]";
    if (v === null || v === undefined) return v === undefined ? null : null;
    var t = typeof v;
    if (t === "string" || t === "number" || t === "boolean") return v;
    if (v instanceof Error) return { __type: "Error", message: v.message, stack: v.stack };
    if (typeof Element !== "undefined" && v instanceof Element) {
      var attrs = {};
      for (var i = 0; i < v.attributes.length; i++) {
        attrs[v.attributes[i].name] = v.attributes[i].value;
      }
      return {
        __type: "Element",
        tag: v.tagName ? v.tagName.toLowerCase() : null,
        attrs: attrs,
        text: (v.textContent || "").slice(0, 500),
      };
    }
    if (typeof NodeList !== "undefined" && v instanceof NodeList) {
      var out = [];
      for (var j = 0; j < v.length && j < 50; j++) out.push(safeSerialize(v[j], depth + 1));
      return { __type: "NodeList", length: v.length, items: out };
    }
    if (typeof DOMRect !== "undefined" && v instanceof DOMRect) {
      return { __type: "DOMRect", x: v.x, y: v.y, width: v.width, height: v.height,
               top: v.top, left: v.left, right: v.right, bottom: v.bottom };
    }
    if (Array.isArray(v)) {
      return v.slice(0, 50).map(function (x) { return safeSerialize(x, depth + 1); });
    }
    if (t === "object") {
      try { JSON.stringify(v); return v; } catch (_e) {}
      try {
        var flat = {};
        for (var k in v) {
          if (Object.prototype.hasOwnProperty.call(v, k)) flat[k] = safeSerialize(v[k], depth + 1);
        }
        return flat;
      } catch (_e) { return String(v); }
    }
    return String(v);
  }

  // --- Chat observer: types into the page, watches for the streaming
  // assistant reply, and emits `harness:response` events back to the app.
  function installChatObserver(svcCfg) {
    if (!svcCfg) return;
    if (window.__harnessChatObserverInstalled) return;
    window.__harnessChatObserverInstalled = true;

    window.__TAURI__.event.listen("harness:send", function (evt) {
      var payload = evt.payload || {};
      if (payload.target !== svcCfg.id) return;
      var turnId = payload.turnId;
      var prompt = payload.prompt || "";
      console.log("[harness] received send for", svcCfg.id, "turnId=" + turnId);

      sendPrompt(svcCfg, prompt)
        .then(function () { startResponseObserver(svcCfg, turnId); })
        .catch(function (err) {
          console.warn("[harness] sendPrompt failed:", err);
          emit("harness:response", {
            turnId: turnId,
            serviceId: svcCfg.id,
            text: "",
            isDone: true,
            error: String((err && (err.stack || err.message)) || err),
          });
        });
    });
  }

  async function sendPrompt(svcCfg, prompt) {
    var input = document.querySelector(svcCfg.inputSel);
    if (!input) throw new Error("prompt input not found: " + svcCfg.inputSel);
    input.focus();

    function setSelectionAll() {
      var sel = window.getSelection();
      sel.removeAllRanges();
      var range = document.createRange();
      range.selectNodeContents(input);
      sel.addRange(range);
    }
    function collapseSelectionToEnd() {
      var sel = window.getSelection();
      sel.removeAllRanges();
      var range = document.createRange();
      range.selectNodeContents(input);
      range.collapse(false);
      sel.addRange(range);
    }

    // Strategy 1: synthetic paste — works on ChatGPT's ProseMirror v3+ but
    // not on Gemini's Quill editor.
    setSelectionAll();
    try {
      var dt = new DataTransfer();
      dt.setData("text/plain", prompt);
      input.dispatchEvent(new ClipboardEvent("paste", {
        clipboardData: dt, bubbles: true, cancelable: true,
      }));
    } catch (_e) { /* swallow */ }

    // Wait a beat for the framework to process.
    await new Promise(function (r) { setTimeout(r, 200); });

    // Strategy 2: if paste didn't land anything, fall back to
    // execCommand("insertText"). This works on Quill / older ProseMirror
    // when the selection is collapsed to the end of the content.
    if ((input.textContent || "").indexOf(prompt) === -1) {
      collapseSelectionToEnd();
      try { document.execCommand("insertText", false, prompt); } catch (_e) {}
      await new Promise(function (r) { setTimeout(r, 200); });
    }

    // Wait up to 3s for the send button to become enabled, then click.
    for (var i = 0; i < 20; i++) {
      await new Promise(function (r) { setTimeout(r, 150); });
      var btn = document.querySelector(svcCfg.sendSel);
      if (btn && !btn.disabled && btn.getAttribute("aria-disabled") !== "true") {
        btn.click();
        return;
      }
    }
    throw new Error("send button never became enabled: " + svcCfg.sendSel);
  }

  function startResponseObserver(svcCfg, turnId) {
    var prevCount = document.querySelectorAll(svcCfg.assistantSel).length;
    var lastText = "";
    var lastChange = Date.now();
    var isDone = false;
    var startedAt = Date.now();
    // When the site's done-signal first flipped to true (0 = not currently).
    var doneSignalSince = 0;

    function finish(finalText, errorMsg) {
      if (isDone) return;
      isDone = true;
      try { observer.disconnect(); } catch (_e) {}
      clearInterval(pollId);
      emit("harness:response", {
        turnId: turnId,
        serviceId: svcCfg.id,
        text: finalText != null ? finalText : lastText,
        isDone: true,
        error: errorMsg || null,
      });
    }

    function tick() {
      if (isDone) return;

      var msgs = document.querySelectorAll(svcCfg.assistantSel);
      if (msgs.length <= prevCount) {
        // Haven't seen the new assistant bubble appear yet.
        if (Date.now() - startedAt > 20000) {
          finish("", "response bubble never appeared within 20s");
        }
        return;
      }

      var latest = msgs[msgs.length - 1];
      // Use textContent instead of innerText because innerText returns ""
      // for elements in webviews that are currently sized 0x0 (which is
      // exactly the state the AI webviews are in when the Chat page is
      // showing). textContent is layout-independent.
      var text = (latest.textContent || "").trim();
      if (text !== lastText) {
        lastText = text;
        lastChange = Date.now();
        emit("harness:response", {
          turnId: turnId,
          serviceId: svcCfg.id,
          text: text,
          isDone: false,
        });
      }

      // "Done" is hard to detect reliably. Many sites hide their stop
      // button momentarily between tokens, so checking it on a single
      // tick gives false positives. We finish only when BOTH the site's
      // done-signal has held for a bit AND the text has been quiet.
      var now = Date.now();
      var signalDone = typeof svcCfg.doneCheck === "function" && svcCfg.doneCheck();
      if (signalDone) {
        doneSignalSince = doneSignalSince || now;
      } else {
        doneSignalSince = 0;
      }
      var signalHeldMs = doneSignalSince ? now - doneSignalSince : 0;
      var quietFor = now - lastChange;

      // Finish conditions: (a) done-signal held for 1.5s AND text quiet 1s,
      //                    (b) text quiet for 5s with content present.
      if (text.length > 0 && signalHeldMs > 1500 && quietFor > 1000) {
        finish(text, null);
      } else if (text.length > 0 && quietFor > 5000) {
        finish(text, null);
      } else if (now - startedAt > 180000) {
        finish(text, "timeout after 180s");
      }
    }

    var observer;
    try {
      observer = new MutationObserver(tick);
      observer.observe(document.body, {
        childList: true, subtree: true, characterData: true,
      });
    } catch (err) {
      console.warn("[harness] MutationObserver failed, falling back to polling:", err);
    }
    var pollId = setInterval(tick, 400);
  }

  function installDevBridge(source) {
    if (window.__harnessDevBridgeInstalled) return;
    window.__harnessDevBridgeInstalled = true;

    // Expose safeSerialize globally so Rust-injected eval snippets can use
    // it to turn DOM nodes / NodeLists / Errors into plain JSON shapes.
    window.__harnessSafeSerialize = safeSerialize;

    // Console mirror: wrap log/info/warn/error to also emit hdev:console.
    ["log", "info", "warn", "error"].forEach(function (level) {
      var orig = console[level].bind(console);
      console[level] = function () {
        var args = [];
        for (var i = 0; i < arguments.length; i++) {
          args.push(safeSerialize(arguments[i]));
        }
        try {
          emit("hdev:console", {
            source: source,
            level: level,
            args: args,
            ts: Date.now(),
          });
        } catch (_e) { /* swallow */ }
        orig.apply(console, arguments);
      };
    });

    // NOTE: eval requests are handled by Rust via direct webview.eval()
    // (bypasses the page's CSP), so there's no listener on the JS side.
  }

  onTauriReady(function () {
    emit("harness:hello", { hostname: host, href: location.href, ts: Date.now() });

    // --- Dev bridge: console mirror + eval handler. -----------------------
    // Stream every console.* call out as "hdev:console" events so the dev
    // bridge can tail them, and listen for "hdev:eval" requests carrying JS
    // to run in this webview.
    installDevBridge(svc ? svc.id : host);

    // --- Chat observer: listens for harness:send, types the prompt into
    // the page, and streams response text back via harness:response.
    installChatObserver(svc);

    // Case A: we're on a known login-redirect host. Definitely signed out.
    if (loginRedirectFor) {
      emit("harness:auth-status", {
        serviceId: loginRedirectFor,
        signedIn: false,
        url: location.href,
      });
      return;
    }

    // Case B: we're on a service's own domain. Check if its prompt input
    // appears within a reasonable grace period.
    if (!svc) return; // some unrelated domain — ignore

    var lastReported = null;
    function report(signedIn) {
      if (signedIn === lastReported) return; // dedupe
      lastReported = signedIn;
      emit("harness:auth-status", {
        serviceId: svc.id,
        signedIn: signedIn,
        url: location.href,
      });
    }

    function hasInput() {
      return document.querySelector(svc.inputSel) !== null;
    }

    // Check on a few timers after load; SPAs hydrate async.
    [0, 400, 1200, 3000].forEach(function (ms) {
      setTimeout(function () {
        if (hasInput()) report(true);
      }, ms);
    });
    // Final verdict at 5s.
    setTimeout(function () {
      if (lastReported === null) report(hasInput());
    }, 5000);

    // Keep watching DOM mutations so we notice when the user signs in /
    // signs out without a full navigation.
    try {
      var mo = new MutationObserver(function () {
        var v = hasInput();
        if (v !== lastReported) report(v);
      });
      mo.observe(document.documentElement, {
        childList: true, subtree: true,
      });
    } catch (err) {
      console.warn("[harness] MutationObserver setup failed:", err);
    }

    // Re-emit the current status every few seconds so the main window's
    // React state stays in sync even after a hot-reload that resets it
    // (the MutationObserver only fires on *changes*, not on subscribers
    // re-mounting).
    setInterval(function () {
      if (lastReported !== null) {
        emit("harness:auth-status", {
          serviceId: svc.id,
          signedIn: lastReported,
          url: location.href,
        });
      } else {
        // No verdict yet — do one more check and report once we have it.
        var v = hasInput();
        if (v) report(v);
      }
    }, 4000);
  });
})();
"##;

// === app entry ===========================================================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState {
            active: Mutex::new(None),
            service_ids: Mutex::new(Vec::new()),
            sidebar_width: Mutex::new(DEFAULT_SIDEBAR_WIDTH),
        })
        .setup(|app| {
            #[cfg(debug_assertions)]
            dev_bridge::start(app.handle().clone());
            let _ = app; // silence unused warning in release builds
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_sidebar_width,
            init_services,
            show_service,
            resize_active,
            send_to_services,
            service_nav,
            reset_service_chats,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
