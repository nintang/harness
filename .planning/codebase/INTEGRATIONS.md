# External Integrations

**Analysis Date:** 2026-04-17

## Tauri Plugins

**tauri-plugin-opener:**
- Purpose: Opens URLs in the default browser
- Frontend SDK: @tauri-apps/plugin-opener ^2
- Backend: tauri-plugin-opener 2 (in Cargo.toml)
- Used for: Opening external links from the app

## Embedded Web Views (Multi-Service Architecture)

The application embeds AI service web views directly:

**ChatGPT (chatgpt.com):**
- Type: Embedded WebView
- Detection: hostname matches chatgpt.com or chat.openai.com
- Auth check: Looks for #prompt-textarea element
- Broadcast support: Injects JS to type into prompt and click send button
- New chat URL: https://chatgpt.com/

**Claude (claude.ai):**
- Type: Embedded WebView
- Detection: hostname matches claude.ai or *.claude.ai
- Auth check: Looks for contenteditable ProseMirror div
- Broadcast support: Injects JS to type into prompt and click send button
- New chat URL: https://claude.ai/new

**Gemini (gemini.google.com):**
- Type: Embedded WebView
- Detection: hostname matches gemini.google.com
- Auth check: Looks for rich-textarea .ql-editor element
- Broadcast support: Injects JS to type into prompt and click send button
- New chat URL: https://gemini.google.com/app

## Tauri IPC Commands

The frontend communicates with the Rust backend via these commands:

- set_sidebar_width: Updates sidebar width state
- init_services: Creates child webviews for each AI service
- show_service: Makes a service visible/hides others
- resize_active: Re-fits the active service to window size
- send_to_services: Broadcasts a prompt to selected services via event emission
- service_nav: Controls navigation (back/forward/reload)
- reset_service_chats: Navigates each service to its new-chat URL

## Tauri Events (Backend to Frontend)

- harness:hello: Smoke-test when a service webview loads
- harness:auth-status: Reports signed-in status (checked via prompt input presence)
- harness:response: Streams AI response text back to the app
- harness:send: Received by service webviews to trigger prompt injection

## Dev Bridge (Debug Mode Only)

- HTTP server on localhost (axum)
- Allows evaluating JS in service webviews for debugging
- Console mirroring from service webviews to the dev bridge
- Only active in debug builds (dead-stripped in release)

## Authentication Approach

**Method:** DOM-based detection (no OAuth integration)
- Each service webview checks for the presence of its prompt input element
- Login redirect hosts are detected (accounts.google.com, auth.openai.com, login.claude.ai)
- Status is periodically re-emitted to stay in sync after hot reloads

## File Storage

**None detected:**
- No local database
- No file system access beyond app configuration
- Services are just embedded webviews, no local data

## Environment Configuration

**No external environment variables required:**
- App uses dev server at localhost:1420
- Tauri handles internal IPC between frontend and backend
- No external API keys needed (services are user-logged-in webviews)

## Webhooks & Callbacks

**None:**
- No incoming webhooks
- No outgoing webhooks
- All communication is internal via Tauri IPC

## Monitoring & Observability

**None detected:**
- No error tracking service
- No structured logging (uses eprintln for errors)
- Dev bridge provides console mirroring during development

---

*Integration audit: 2026-04-17*
