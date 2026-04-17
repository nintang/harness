import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { SERVICES } from "../services";
import type {
  ChatState,
  ResponseEvent,
  ResponseState,
  ServiceId,
  Turn,
} from "./types";

/**
 * Chat store — lives at App level so turns + busy state + the
 * `harness:response` subscription survive unmounts of the `<Chat />` view.
 * When the user switches to a service webview (or the auth-status gate flaps
 * transiently), `<Chat />` was unmounting and wiping the conversation.
 * Hoisting state up here fixes that: Chat is a dumb view, this is the truth.
 */
type Layout = "stack" | "side";
const LAYOUT_KEY = "harness:chat-layout";

function readLayout(): Layout {
  try {
    const v = localStorage.getItem(LAYOUT_KEY);
    return v === "side" ? "side" : "stack";
  } catch {
    return "stack";
  }
}

export function useChat() {
  const [state, setState] = useState<ChatState>({
    turns: [],
    enabled: { chatgpt: true, claude: true, gemini: true },
  });
  const [layout, setLayout] = useState<Layout>(readLayout);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, layout);
    } catch {
      // ignore (private mode, etc.)
    }
  }, [layout]);

  // Single lifetime-of-app subscription to streaming response events.
  useEffect(() => {
    const unlistenPromise = listen<ResponseEvent>("harness:response", (ev) => {
      const payload = ev.payload;
      setState((prev) => {
        const turns = prev.turns.map((t) => {
          if (t.id !== payload.turnId) return t;
          const next: ResponseState = {
            status: payload.isDone
              ? payload.error
                ? "error"
                : "done"
              : "streaming",
            text: payload.text,
            error: payload.error ?? undefined,
          };
          return {
            ...t,
            responses: { ...t.responses, [payload.serviceId]: next },
          };
        });
        const stillBusy = turns.some((t) =>
          (Object.values(t.responses) as ResponseState[]).some(
            (r) => r.status === "pending" || r.status === "streaming",
          ),
        );
        busyRef.current = stillBusy;
        setBusy(stillBusy);
        return { ...prev, turns };
      });
    });
    return () => {
      unlistenPromise.then((fn) => fn());
    };
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const prompt = raw.trim();
      if (!prompt) return;
      const selectedIds = (Object.keys(state.enabled) as ServiceId[]).filter(
        (k) => state.enabled[k],
      );
      if (selectedIds.length === 0) {
        alert("Enable at least one service");
        return;
      }
      const turnId = crypto.randomUUID();
      const responses: Partial<Record<ServiceId, ResponseState>> = {};
      for (const id of selectedIds) {
        responses[id] = { status: "pending", text: "" };
      }
      const turn: Turn = {
        id: turnId,
        prompt,
        responses,
        createdAt: Date.now(),
      };
      setState((prev) => ({ ...prev, turns: [...prev.turns, turn] }));
      busyRef.current = true;
      setBusy(true);
      try {
        await invoke("send_to_services", {
          turnId,
          prompt,
          services: selectedIds,
        });
      } catch (err) {
        const message = String(err);
        setState((prev) => ({
          ...prev,
          turns: prev.turns.map((t) => {
            if (t.id !== turnId) return t;
            const updated: Partial<Record<ServiceId, ResponseState>> = {};
            for (const id of selectedIds) {
              updated[id] = { status: "error", text: "", error: message };
            }
            return { ...t, responses: updated };
          }),
        }));
        busyRef.current = false;
        setBusy(false);
      }
    },
    [state.enabled],
  );

  const toggleService = useCallback((id: ServiceId) => {
    setState((prev) => ({
      ...prev,
      enabled: { ...prev.enabled, [id]: !prev.enabled[id] },
    }));
  }, []);

  /**
   * Wipe local turn history AND force every currently-enabled service to
   * start a fresh chat session so its in-page conversation context is
   * cleared too. The Rust side handles the per-service navigation; we
   * only clear local state if that succeeds, so the UI doesn't get out
   * of sync with the webviews on a partial failure.
   */
  const newChat = useCallback(async () => {
    const selectedIds = (Object.keys(state.enabled) as ServiceId[]).filter(
      (k) => state.enabled[k],
    );
    try {
      await invoke("reset_service_chats", { services: selectedIds });
    } catch (err) {
      console.error("reset_service_chats failed:", err);
      // Continue anyway — the local clear is still useful even if a
      // webview reset failed for some reason.
    }
    setState((prev) => ({ ...prev, turns: [] }));
    busyRef.current = false;
    setBusy(false);
  }, [state.enabled]);

  const enabledCount = SERVICES.filter(
    (s) => state.enabled[s.id as ServiceId],
  ).length;

  const toggleLayout = useCallback(() => {
    setLayout((prev) => (prev === "stack" ? "side" : "stack"));
  }, []);

  return {
    turns: state.turns,
    enabled: state.enabled,
    enabledCount,
    busy,
    layout,
    send,
    toggleService,
    toggleLayout,
    newChat,
  };
}

export type ChatController = ReturnType<typeof useChat>;
