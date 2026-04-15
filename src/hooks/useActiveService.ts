import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  CHAT_ID,
  SERVICES,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_COLLAPSED,
} from "../services";

/**
 * Manages three pieces of state: which item is currently active in the
 * sidebar, whether the sidebar is collapsed, and the Rust-side child
 * webviews that render the AI services.
 *
 * On first mount:
 *   - asks Rust to create one child webview per service (each pre-loads its URL)
 *   - selects the Broadcast item by default, which hides all service webviews
 *     and reveals the in-app Hub page
 *
 * On every selection change:
 *   - asks Rust to reposition the chosen service's webview over the content
 *     pane and collapse the others to 0x0. Selecting Broadcast collapses all
 *     of them.
 *
 * On collapse toggle:
 *   - tells Rust the new sidebar width so the active webview re-fits.
 *
 * On window resize:
 *   - asks Rust to re-fit the currently active webview to the new window size.
 */
export function useActiveService() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const initRef = useRef(false);

  // Initialise the child webviews exactly once.
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    (async () => {
      try {
        await invoke("set_sidebar_width", { width: SIDEBAR_WIDTH });
        await invoke("init_services", {
          services: SERVICES.map((s) => ({ id: s.id, url: s.url })),
        });
        // Default to Broadcast so the user sees the hub UI first.
        await invoke("show_service", { id: CHAT_ID });
        setActiveId(CHAT_ID);
      } catch (err) {
        console.error("Failed to initialise services:", err);
      }
    })();
  }, []);

  // Track window resizes so the active webview keeps filling the content pane.
  useEffect(() => {
    const win = getCurrentWindow();
    let unlisten: (() => void) | undefined;

    (async () => {
      unlisten = await win.onResized(() => {
        invoke("resize_active").catch((err) => {
          console.error("resize_active failed:", err);
        });
      });
    })();

    return () => {
      unlisten?.();
    };
  }, []);

  // When the sidebar collapses/expands, tell Rust the new width so it can
  // re-position the active webview.
  useEffect(() => {
    const width = collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH;
    invoke("set_sidebar_width", { width })
      .then(() => invoke("resize_active"))
      .catch((err) => console.error("sidebar width update failed:", err));
  }, [collapsed]);

  function select(id: string) {
    invoke("show_service", { id })
      .then(() => setActiveId(id))
      .catch((err) => console.error("show_service failed:", err));
  }

  function toggleCollapsed() {
    setCollapsed((c) => !c);
  }

  return { activeId, collapsed, select, toggleCollapsed };
}
