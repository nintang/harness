// Harness Dev Bridge — client side for the MAIN React window.
//
// In dev builds this module wires up:
//   - A `console.*` mirror that forwards every log to the Rust dev bridge
//     via the `hdev:console` event, so Claude can tail the main window's
//     console output through `hdev tail`.
//   - An `hdev:eval` listener that runs Rust-issued JS in this window and
//     replies with `hdev:eval-result`, so Claude can run
//     `hdev eval main '<code>'` and inspect React state.
//
// Import and call `installDevBridge()` once from `main.tsx`, gated behind
// `import.meta.env.DEV` so production bundles don't include it.

import { emit, listen } from "@tauri-apps/api/event";

type ConsoleLevel = "log" | "info" | "warn" | "error";

function safeSerialize(v: unknown, depth = 0): unknown {
  if (depth > 3) return "[deep]";
  if (v === null || v === undefined) return null;
  const t = typeof v;
  if (t === "string" || t === "number" || t === "boolean") return v;
  if (v instanceof Error) {
    return { __type: "Error", message: v.message, stack: v.stack };
  }
  if (typeof Element !== "undefined" && v instanceof Element) {
    const attrs: Record<string, string> = {};
    for (let i = 0; i < v.attributes.length; i++) {
      attrs[v.attributes[i].name] = v.attributes[i].value;
    }
    return {
      __type: "Element",
      tag: v.tagName?.toLowerCase() ?? null,
      attrs,
      text: (v.textContent ?? "").slice(0, 500),
    };
  }
  if (typeof NodeList !== "undefined" && v instanceof NodeList) {
    const items: unknown[] = [];
    for (let j = 0; j < Math.min(v.length, 50); j++) {
      items.push(safeSerialize(v[j], depth + 1));
    }
    return { __type: "NodeList", length: v.length, items };
  }
  if (typeof DOMRect !== "undefined" && v instanceof DOMRect) {
    return {
      __type: "DOMRect",
      x: v.x, y: v.y, width: v.width, height: v.height,
      top: v.top, left: v.left, right: v.right, bottom: v.bottom,
    };
  }
  if (Array.isArray(v)) {
    return v.slice(0, 50).map((x) => safeSerialize(x, depth + 1));
  }
  if (t === "object") {
    try {
      JSON.stringify(v);
      return v;
    } catch {
      /* fall through to flattening */
    }
    try {
      const flat: Record<string, unknown> = {};
      for (const k in v as Record<string, unknown>) {
        if (Object.prototype.hasOwnProperty.call(v, k)) {
          flat[k] = safeSerialize((v as Record<string, unknown>)[k], depth + 1);
        }
      }
      return flat;
    } catch {
      return String(v);
    }
  }
  return String(v);
}

export function installDevBridge() {
  if ((window as unknown as { __harnessDevBridgeInstalled?: boolean })
      .__harnessDevBridgeInstalled) {
    return;
  }
  (window as unknown as { __harnessDevBridgeInstalled?: boolean })
    .__harnessDevBridgeInstalled = true;

  const source = "main";

  // Expose safeSerialize globally so Rust-injected eval snippets can call
  // it on values before sending them back.
  (window as unknown as { __harnessSafeSerialize?: (v: unknown) => unknown })
    .__harnessSafeSerialize = safeSerialize;

  // Console mirror.
  (["log", "info", "warn", "error"] as ConsoleLevel[]).forEach((level) => {
    const orig = console[level].bind(console);
    console[level] = ((...args: unknown[]) => {
      try {
        emit("hdev:console", {
          source,
          level,
          args: args.map((a) => safeSerialize(a)),
          ts: Date.now(),
        });
      } catch {
        /* swallow */
      }
      orig(...args);
    }) as typeof console.log;
  });

  // NOTE: eval requests are handled by Rust via direct webview.eval(),
  // which bypasses the page's CSP. No listener needed here.

  // Silence unused-import warnings for `listen` while keeping it easy to
  // add event listeners later if needed.
  void listen;

  console.log("[harness-dev] main-window bridge installed");
}
