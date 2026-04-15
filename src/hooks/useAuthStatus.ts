import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { SERVICES } from "../services";

export type ServiceId = "chatgpt" | "claude" | "gemini";
export type AuthState = "unknown" | "signed_in" | "signed_out";

type AuthStatusPayload = {
  serviceId: ServiceId;
  signedIn: boolean;
  url: string;
};

/**
 * Subscribes to `harness:auth-status` events emitted by the init-script
 * running in each AI service webview. Each event tells us whether that
 * service is currently signed in. React uses this to gate access to the
 * Chat page — the user can't send prompts until every service is signed in.
 *
 * Once a service has been observed as `signed_in` during this session, we
 * never flip it back to `signed_out` based on a later re-emit. The re-emit
 * heuristic runs every 4s inside each webview and is occasionally wrong
 * (e.g. a 0x0 hidden webview, a mid-load DOM state). A false negative used
 * to kick the user out of the Chat UI and wipe their turn history; latching
 * the positive signal is a much cheaper fix than making the selectors
 * bulletproof for every ephemeral DOM state in three services.
 */
export function useAuthStatus() {
  const initial: Record<ServiceId, AuthState> = {
    chatgpt: "unknown",
    claude: "unknown",
    gemini: "unknown",
  };
  const [status, setStatus] = useState<Record<ServiceId, AuthState>>(initial);
  const latchedRef = useRef<Record<ServiceId, boolean>>({
    chatgpt: false,
    claude: false,
    gemini: false,
  });

  useEffect(() => {
    const off = listen<AuthStatusPayload>("harness:auth-status", (ev) => {
      const { serviceId, signedIn } = ev.payload;
      if (latchedRef.current[serviceId] && !signedIn) {
        // Ignore spurious sign-out after a confirmed sign-in.
        return;
      }
      if (signedIn) latchedRef.current[serviceId] = true;
      console.log(
        `[harness] auth-status ${serviceId}: ${signedIn ? "signed_in" : "signed_out"}`,
      );
      setStatus((prev) => ({
        ...prev,
        [serviceId]: signedIn ? "signed_in" : "signed_out",
      }));
    });
    return () => {
      off.then((f) => f());
    };
  }, []);

  const allSignedIn = SERVICES.every(
    (s) => status[s.id as ServiceId] === "signed_in",
  );
  const anyUnknown = SERVICES.some(
    (s) => status[s.id as ServiceId] === "unknown",
  );

  return { status, allSignedIn, anyUnknown };
}
