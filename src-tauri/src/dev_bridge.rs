//! Harness Dev Bridge — a localhost-only HTTP server that lets Claude (or
//! any dev tool) introspect the running app: run JS inside any webview,
//! stream console output, enumerate windows, etc.
//!
//! This module is compiled **only** in debug builds (`#[cfg(debug_assertions)]`
//! at the module declaration in `lib.rs`). Release builds contain zero lines
//! of this code.
//!
//! Security model: bind to 127.0.0.1 exclusively and refuse requests carrying
//! `Origin` or `Referer` headers (browser-originated requests). This prevents
//! a drive-by web page from using your browser's cookies to reach localhost
//! and run JS in your logged-in AI webviews. Any non-browser local process
//! can still reach the server; that's the explicit trust boundary.

use std::convert::Infallible;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use axum::{
    extract::State,
    http::{HeaderMap, StatusCode},
    response::{sse::Event as SseEvent, IntoResponse, Json, Sse},
    routing::{get, post},
    Router,
};
use dashmap::DashMap;
use futures_util::stream::Stream;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Listener, Manager};
use tokio::sync::{broadcast, oneshot};
use tokio_stream::wrappers::BroadcastStream;

/// TCP port the bridge listens on. Override with `HARNESS_DEV_PORT` env var.
const DEFAULT_PORT: u16 = 9909;

/// Max time we'll wait for an eval result to come back from a webview.
const DEFAULT_EVAL_TIMEOUT_MS: u64 = 5000;

/// Ring-buffer size for the /tail SSE event stream. Newly-connected tails
/// get up to this many most-recent events replayed.
const TAIL_BUFFER_SIZE: usize = 256;

// === shared state =======================================================

/// Request/response correlation map for /eval. Each in-flight eval has a
/// unique id; when the matching `hdev:eval-result` event comes back from a
/// webview we use the id to wake up the HTTP handler.
type EvalRegistry = Arc<DashMap<u64, oneshot::Sender<EvalOutcome>>>;

/// Shared state handed to every axum handler.
#[derive(Clone)]
struct BridgeState {
    app: AppHandle,
    evals: EvalRegistry,
    req_counter: Arc<AtomicU64>,
    events_tx: broadcast::Sender<StreamEvent>,
    tail_buffer: Arc<Mutex<Vec<StreamEvent>>>,
}

// === public entry point =================================================

/// Spawn the dev bridge. Returns immediately; the server runs on a tokio
/// task owned by Tauri's async runtime for the lifetime of the app.
pub fn start(app: AppHandle) {
    let port: u16 = std::env::var("HARNESS_DEV_PORT")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(DEFAULT_PORT);

    let (events_tx, _) = broadcast::channel::<StreamEvent>(TAIL_BUFFER_SIZE * 2);
    let state = BridgeState {
        app: app.clone(),
        evals: Arc::new(DashMap::new()),
        req_counter: Arc::new(AtomicU64::new(1)),
        events_tx: events_tx.clone(),
        tail_buffer: Arc::new(Mutex::new(Vec::with_capacity(TAIL_BUFFER_SIZE))),
    };

    install_event_listeners(&state);

    tauri::async_runtime::spawn(async move {
        if let Err(err) = serve(state, port).await {
            eprintln!("[harness-dev] server exited with error: {err}");
        }
    });
}

async fn serve(
    state: BridgeState,
    port: u16,
) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let addr = SocketAddr::new(IpAddr::V4(Ipv4Addr::LOCALHOST), port);

    let router = Router::new()
        .route("/healthz", get(healthz))
        .route("/list", get(list))
        .route("/eval", post(eval))
        .route("/tail", get(tail))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    eprintln!(
        "[harness-dev] bridge listening on http://{addr}  (try: curl http://{addr}/healthz)"
    );
    axum::serve(listener, router).await?;
    Ok(())
}

// === Tauri event listeners ==============================================

fn install_event_listeners(state: &BridgeState) {
    // Eval responses from injected scripts.
    {
        let evals = state.evals.clone();
        state.app.listen_any("hdev:eval-result", move |event| {
            let payload = event.payload();
            match serde_json::from_str::<EvalResultMessage>(payload) {
                Ok(msg) => {
                    if let Some((_, tx)) = evals.remove(&msg.req_id) {
                        let _ = tx.send(EvalOutcome {
                            ok: msg.ok,
                            value: msg.value,
                            error: msg.error,
                        });
                    }
                    // A late eval-result after timeout is harmless; ignore.
                }
                Err(err) => eprintln!("[harness-dev] bad eval-result payload: {err} ({payload})"),
            }
        });
    }

    // Console mirrors from every webview (including the main React window).
    {
        let events_tx = state.events_tx.clone();
        let tail_buffer = state.tail_buffer.clone();
        state.app.listen_any("hdev:console", move |event| {
            let payload = event.payload();
            match serde_json::from_str::<ConsoleMessage>(payload) {
                Ok(msg) => {
                    let ev = StreamEvent::console(msg);
                    push_to_tail(&tail_buffer, &ev);
                    let _ = events_tx.send(ev);
                }
                Err(err) => eprintln!("[harness-dev] bad console payload: {err} ({payload})"),
            }
        });
    }

    // Every harness:* event we care about, fanned into /tail.
    for topic in ["harness:hello", "harness:auth-status", "harness:response"] {
        let events_tx = state.events_tx.clone();
        let tail_buffer = state.tail_buffer.clone();
        let topic_str = topic.to_string();
        state.app.listen_any(topic, move |event| {
            let payload: Value =
                serde_json::from_str(event.payload()).unwrap_or(Value::Null);
            let ev = StreamEvent::app_event(&topic_str, payload);
            push_to_tail(&tail_buffer, &ev);
            let _ = events_tx.send(ev);
        });
    }
}

fn push_to_tail(buf: &Arc<Mutex<Vec<StreamEvent>>>, ev: &StreamEvent) {
    if let Ok(mut guard) = buf.lock() {
        if guard.len() >= TAIL_BUFFER_SIZE {
            guard.remove(0);
        }
        guard.push(ev.clone());
    }
}

// === middleware =========================================================

/// Reject requests that carry browser-only headers (`Origin`, `Referer`) so
/// a malicious web page cannot use your browser's session to reach localhost.
fn reject_browser(headers: &HeaderMap) -> Option<axum::response::Response> {
    if headers.contains_key("origin") || headers.contains_key("referer") {
        let body = Json(json!({
            "ok": false,
            "error": "browser-originated requests are not allowed on the dev bridge"
        }));
        return Some((StatusCode::FORBIDDEN, body).into_response());
    }
    None
}

// === handlers ===========================================================

async fn healthz(headers: HeaderMap) -> impl IntoResponse {
    if let Some(r) = reject_browser(&headers) {
        return r;
    }
    Json(json!({
        "ok": true,
        "service": "harness-dev",
        "version": env!("CARGO_PKG_VERSION"),
    }))
    .into_response()
}

async fn list(headers: HeaderMap, State(state): State<BridgeState>) -> impl IntoResponse {
    if let Some(r) = reject_browser(&headers) {
        return r;
    }
    let webviews = state.app.webviews();
    let items: Vec<Value> = webviews
        .iter()
        .map(|(label, wv)| {
            let url = wv.url().map(|u| u.to_string()).unwrap_or_default();
            // title() does not exist on Webview in Tauri 2; we'll return
            // null for now and let /eval fetch document.title if needed.
            json!({ "label": label, "url": url })
        })
        .collect();
    Json(items).into_response()
}

#[derive(Deserialize)]
struct EvalRequest {
    target: String,
    code: String,
    #[serde(default)]
    timeout_ms: Option<u64>,
}

async fn eval(
    headers: HeaderMap,
    State(state): State<BridgeState>,
    Json(req): Json<EvalRequest>,
) -> impl IntoResponse {
    if let Some(r) = reject_browser(&headers) {
        return r;
    }

    let started = Instant::now();
    let timeout = Duration::from_millis(req.timeout_ms.unwrap_or(DEFAULT_EVAL_TIMEOUT_MS));

    // Verify the target webview exists before emitting.
    if state.app.get_webview(&req.target).is_none() {
        return Json(json!({
            "ok": false,
            "error": format!("webview '{}' not found", req.target),
            "dur_ms": started.elapsed().as_millis(),
        }))
        .into_response();
    }

    let req_id = state.req_counter.fetch_add(1, Ordering::SeqCst);
    let (tx, rx) = oneshot::channel();
    state.evals.insert(req_id, tx);

    // Inject user code via webview.eval. WKWebView's evaluateJavaScript
    // bypasses CSP (the injection is from native, not the page) — but any
    // `eval()` or `new Function()` *inside* the injected JS still runs in
    // the page's security context and CSP will block it on sites like
    // chatgpt.com. So we inline the user's code directly as an expression
    // inside an async IIFE, no runtime compilation.
    //
    // Limitation: the user's code must be an EXPRESSION. If they need
    // statements, they can wrap in their own IIFE, e.g.
    //   `(() => { const x = 1; return x + 1 })()`
    //
    // Response is posted back via hdev:eval-result event.
    let js = format!(
        r#"
        (async () => {{
          try {{
            var __v = await (async () => ({code}))();
            var __ser = window.__harnessSafeSerialize;
            var __value = typeof __ser === 'function' ? __ser(__v) : __v;
            window.__TAURI__.event.emit("hdev:eval-result", {{
              reqId: {req_id},
              ok: true,
              value: __value
            }});
          }} catch (__err) {{
            window.__TAURI__.event.emit("hdev:eval-result", {{
              reqId: {req_id},
              ok: false,
              error: String((__err && (__err.stack || __err.message)) || __err)
            }});
          }}
        }})();
        "#,
        code = req.code,
        req_id = req_id,
    );
    let webview = state.app.get_webview(&req.target).unwrap();
    if let Err(err) = webview.eval(&js) {
        state.evals.remove(&req_id);
        return Json(json!({
            "ok": false,
            "error": format!("webview.eval({}) failed: {err}", req.target),
            "dur_ms": started.elapsed().as_millis(),
        }))
        .into_response();
    }

    let outcome = match tokio::time::timeout(timeout, rx).await {
        Ok(Ok(outcome)) => outcome,
        Ok(Err(_)) => {
            state.evals.remove(&req_id);
            return Json(json!({
                "ok": false,
                "error": "eval response channel closed",
                "dur_ms": started.elapsed().as_millis(),
            }))
            .into_response();
        }
        Err(_) => {
            state.evals.remove(&req_id);
            return Json(json!({
                "ok": false,
                "error": format!("eval timed out after {} ms", timeout.as_millis()),
                "dur_ms": started.elapsed().as_millis(),
            }))
            .into_response();
        }
    };

    Json(json!({
        "ok": outcome.ok,
        "value": outcome.value,
        "error": outcome.error,
        "dur_ms": started.elapsed().as_millis(),
    }))
    .into_response()
}

async fn tail(
    headers: HeaderMap,
    State(state): State<BridgeState>,
) -> impl IntoResponse {
    if let Some(r) = reject_browser(&headers) {
        return r;
    }

    // Replay recent history to the new subscriber, then stream live events.
    let history: Vec<StreamEvent> = state
        .tail_buffer
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default();
    let rx = state.events_tx.subscribe();

    let history_stream = futures_util::stream::iter(history.into_iter().map(stream_to_sse));
    let live_stream =
        BroadcastStream::new(rx).filter_map(|res| async move { res.ok().map(stream_to_sse) });
    let combined = history_stream.chain(live_stream);

    Sse::new(combined)
        .keep_alive(axum::response::sse::KeepAlive::default())
        .into_response()
}

fn stream_to_sse(ev: StreamEvent) -> Result<SseEvent, Infallible> {
    let data = serde_json::to_string(&ev).unwrap_or_else(|_| "{}".into());
    Ok(SseEvent::default().data(data))
}

// === wire types =========================================================

/// Payload from the injected script on `hdev:eval-result`.
#[derive(Deserialize)]
struct EvalResultMessage {
    #[serde(rename = "reqId")]
    req_id: u64,
    ok: bool,
    #[serde(default)]
    value: Value,
    #[serde(default)]
    error: Option<String>,
}

struct EvalOutcome {
    ok: bool,
    value: Value,
    error: Option<String>,
}

/// Payload from the injected console-mirror on `hdev:console`.
#[derive(Deserialize, Serialize, Clone)]
struct ConsoleMessage {
    source: String,
    level: String,
    args: Vec<Value>,
    #[serde(default)]
    ts: Option<u64>,
}

/// One entry in the /tail SSE stream.
#[derive(Serialize, Clone)]
#[serde(tag = "kind", rename_all = "snake_case")]
enum StreamEvent {
    Console {
        source: String,
        level: String,
        args: Vec<Value>,
        ts: u64,
    },
    Event {
        name: String,
        payload: Value,
        ts: u64,
    },
}

impl StreamEvent {
    fn console(msg: ConsoleMessage) -> Self {
        StreamEvent::Console {
            source: msg.source,
            level: msg.level,
            args: msg.args,
            ts: msg.ts.unwrap_or_else(now_ms),
        }
    }
    fn app_event(name: &str, payload: Value) -> Self {
        StreamEvent::Event {
            name: name.to_string(),
            payload,
            ts: now_ms(),
        }
    }
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

// === required extension trait methods ===================================

use futures_util::StreamExt;
