export type Service = {
  /** Stable id. Used as the webview label in Tauri, so it must be unique and URL-safe. */
  id: string;
  /** Display name shown in the sidebar. */
  name: string;
  /** Initial URL to load in the service's webview. */
  url: string;
  /** URL to an SVG logo (rendered as <img src>) shown in the sidebar button. */
  logo: string;
};

export const SERVICES: Service[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    url: "https://chatgpt.com",
    // Simple Icons disables hex-color override on the OpenAI mark for
    // brand-guideline reasons; the bare URL serves the official purple.
    logo: "https://cdn.simpleicons.org/openai",
  },
  {
    id: "claude",
    name: "Claude",
    url: "https://claude.ai",
    logo: "https://cdn.simpleicons.org/claude/D97757",
  },
  {
    id: "gemini",
    name: "Gemini",
    url: "https://gemini.google.com",
    logo: "https://cdn.simpleicons.org/googlegemini/4285F4",
  },
];

/**
 * Special sidebar item id for the in-app unified chat page.
 * It is NOT backed by a child webview — selecting it hides all service
 * webviews so the React-based Chat component is visible beneath.
 */
export const CHAT_ID = "chat";

/**
 * Width of the expanded sidebar in CSS pixels.
 * MUST stay in sync with SIDEBAR_WIDTH in src-tauri/src/lib.rs.
 */
export const SIDEBAR_WIDTH = 220;

/**
 * Width of the collapsed sidebar in CSS pixels.
 * MUST stay in sync with SIDEBAR_WIDTH_COLLAPSED in src-tauri/src/lib.rs.
 */
export const SIDEBAR_WIDTH_COLLAPSED = 60;
