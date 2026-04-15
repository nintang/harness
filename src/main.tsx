import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Dev-only: install the harness dev bridge (console mirror + eval handler)
// so Claude can tail console output and run JS in the main window via
// `hdev eval main …`.
if (import.meta.env.DEV) {
  import("./devBridge").then(({ installDevBridge }) => installDevBridge());
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
