# Codebase Concerns

**Analysis Date:** 2026-04-17

## Security Considerations

### Critical: CSP Disabled

- **Issue:** `"csp": null` in `src-tauri/tauri.conf.json`
- **Risk:** No Content Security Policy protection. Any cross-site scripting vulnerabilities in the React app or injected scripts can freely load external resources, execute inline scripts, and make arbitrary network requests.
- **Files:** `src-tauri/tauri.conf.json` (line 26)
- **Mitigation:** Define a restrictive CSP that blocks inline scripts (`script-src 'self'`), restricts connect sources to known AI service domains only, and prevents frame embedding.

### High: Dev Bridge Exposed on Localhost

- **Issue:** `dev_bridge.rs` binds to `127.0.0.1:9909` with no authentication
- **Risk:** Any local process can execute arbitrary JavaScript in any webview, including the authenticated AI service webviews. While browser-originated requests are blocked, malware on the developer's machine has full access.
- **Files:** `src-tauri/src/dev_bridge.rs` (line 94)
- **Current mitigation:** Rejects `Origin`/`Referer` headers, binds to localhost only
- **Recommendation:** Document that this should never be enabled in production builds (currently guarded by `#[cfg(debug_assertions)]` but this is implicit)

### High: Tauri Capabilities Allow Remote URLs

- **Issue:** `service-webviews.json` configures `webviews` with hardcoded URLs for chatgpt.com, claude.ai, and gemini.google.com, but these are stored in a capability file that allows any URL matching `https://chatgpt.com/*`, etc.
- **Files:** `src-tauri/capabilities/service-webviews.json` (lines 6-12)
- **Risk:** If any of these domains are compromised, the injected scripts run in the webview context could exfiltrate conversation data. The current setup trusts these external domains completely.
- **Current mitigation:** None
- **Recommendation:** Consider Content Security Policy at the Tauri level to restrict what the webviews can do

### Medium: No Input Sanitization on Broadcast Prompts

- **Issue:** User-provided prompts are sent directly to external AI services via the injected script without sanitization
- **Risk:** If there's an issue with how the prompt is injected (e.g., DOM Clobbering or XSS in the AI service), the raw prompt could be executed
- **Files:** `src-tauri/src/lib.rs` (lines 160-177), INJECT_SCRIPT (lines 489-543)
- **Current mitigation:** None
- **Recommendation:** Escape special characters when injecting prompts

---

## Technical Debt

### Critical: DOM Selector Dependencies for Auth Detection

- **Issue:** Auth state detection relies on fragile CSS selectors like `#prompt-textarea`, `div[contenteditable="true"].ProseMirror`, etc. These selectors are hardcoded in the INIT_SCRIPT with no versioning or fallback.
- **Files:** `src-tauri/src/lib.rs` (lines 336-373)
- **Impact:** When ChatGPT, Claude, or Gemini update their UI (which happens frequently), the auth detection will break silently. Users will be stuck at the sign-in gate unable to use the tool.
- **Fix approach:** Implement a selector registration system, add health checks that verify selectors work, or use a more robust detection method (e.g., API response inspection)

### High: No Graceful Degradation When Services Change UI

- **Issue:** The `doneCheck` functions in `INIT_SCRIPT` check for specific DOM elements (stop buttons, regenerate buttons) to detect streaming completion
- **Impact:** Response streaming will hang or misreport status when services change their UI patterns
- **Files:** `src-tauri/src/lib.rs` (lines 342-373)
- **Fix approach:** Add timeout-based fallback in addition to DOM-based checks

### Medium: Hardcoded "New Chat" URLs

- **Issue:** `new_chat_url()` function hardcodes the reset URLs for each service
- **Impact:** If any service changes their "new chat" URL (e.g., from `/new` to `/chat/new`), the reset functionality will fail
- **Files:** `src-tauri/src/lib.rs` (lines 202-209)
- **Fix approach:** Discover reset URLs dynamically or document the maintenance burden

### Medium: No Persistence Layer

- **Issue:** Turn history lives only in React state (memory). Refreshing the app wipes all conversation history.
- **Impact:** Users cannot close and reopen the app without losing context
- **Files:** `src/chat/useChat.ts` (lines 21-26)
- **Fix approach:** Implement local storage or IndexedDB persistence for chat history

---

## Performance Concerns

### High: Response Observation Uses Constant Memory Polling

- **Issue:** The response observer runs `setInterval(tick, 400)` which fires every 400ms indefinitely, and uses a MutationObserver on `document.body` with full `subtree: true`
- **Impact:** Continuous CPU usage and memory in all three AI service webviews, even when not actively processing a response
- **Files:** `src-tauri/src/lib.rs` (lines 622-631)
- **Fix approach:** Debounce observer, pause during idle periods, or use more specific DOM targets

### Medium: Console Mirror Sends All Logs

- **Issue:** The dev bridge wraps ALL console.* calls and emits them as events, including high-frequency React renders
- **Impact:** Performance overhead in development mode when logging is heavy
- **Files:** `src-tauri/src/lib.rs` (lines 643-660), `src-tauri/src/dev_bridge.rs` (lines 136-149)
- **Fix approach:** Filter to only `warn` and `error` levels, or provide a way to disable

---

## Known Functional Gaps

### Critical: No Error Recovery for Service Webviews

- **Issue:** If `init_services` fails for one service (e.g., network timeout), the other services still initialize but there's no way to retry just the failed one
- **Impact:** User must restart the entire app to retry a failed service initialization
- **Files:** `src-tauri/src/lib.rs` (lines 76-119)
- **Fix approach:** Add a `retry_service(id)` command

### High: No Offline Mode

- **Issue:** The app requires all three AI services to be reachable to function. If any service is down, the user is blocked.
- **Impact:** No ability to use the app with fewer than all three services, or to queue prompts for later delivery
- **Fix approach:** Implement fallback mode that works with available services only

### Medium: No Rate Limiting or Queue Management

- **Issue:** `send_to_services` fires events immediately without any queue. If a user rapidly clicks send, requests pile up in each service.
- **Impact:** Potential rate limiting from AI services, confusing UI state
- **Files:** `src/chat/useChat.ts` (lines 64-113)
- **Fix approach:** Add request queuing and disable composer while busy

### Medium: No Response Copy/Export

- **Issue:** There's no UI to copy individual responses or export conversation history
- **Impact:** Users must manually select text in each response bubble
- **Fix approach:** Add copy button to each `ResponseBubble`

---

## Fragile Areas

### High: Auth Latch Is One-Way

- **Issue:** Once `signed_in` is detected, it's latched and never resets. Users who sign out in the service webview won't trigger the auth gate to re-appear.
- **Files:** `src/hooks/useAuthStatus.ts` (lines 44-48)
- **Impact:** Security risk — the app thinks users are signed in when they've actually signed out
- **Fix approach:** Provide a way to force re-check auth status (e.g., manual "refresh auth" button) or periodic re-verification

### Medium: Hot Reload Can Duplicate Services

- **Issue:** `init_services` skips creation if `app.webviews().contains_key(&service.id)`, but the existing webview may be in a broken state after a hot reload
- **Impact:** Stale webview state persists across dev hot reloads
- **Files:** `src-tauri/src/lib.rs` (lines 93-97)
- **Fix approach:** Add a force-reset option or detect webview health

### Medium: No Proper Cleanup of Event Listeners

- **Issue:** The INJECT_SCRIPT installs `setInterval` for auth status re-checks that never clear. MutationObservers installed in the script also lack explicit cleanup.
- **Impact:** Memory leaks in service webviews over time
- **Files:** `src-tauri/src/lib.rs` (lines 721-749)
- **Fix approach:** Return cleanup functions in the script

---

## Test Coverage Gaps

### High: No Test Files Present

- **Issue:** No `*.test.*`, `*.spec.*`, or test configuration files found in the codebase
- **Risk:** Any refactoring or Rust backend changes could break functionality without detection
- **Files:** Entire codebase
- **Priority:** High
- **Fix approach:** Add Vitest for React components and integration tests, add Rust tests for command handlers

---

## Dependencies at Risk

### Medium: External Logo Dependencies

- **Issue:** Service logos load from `cdn.simpleicons.org` — an external CDN
- **Impact:** If the CDN is down, logos show as broken images
- **Files:** `src/services.ts` (lines 19, 25, 31)
- **Fix approach:** Bundle logos locally or use a fallback

### Medium: Tauri 2 Unstable Features

- **Issue:** `tauri = { version = "2", features = ["unstable"] }`
- **Impact:** Breaking changes could occur in minor updates
- **Files:** `src-tauri/Cargo.toml` (line 21)
- **Fix approach:** Pin to specific version, monitor Tauri 2 stability announcements

---

## Scaling Limits

### Low: No Identified Hard Limits Yet

- The app is a prototype. As designed, it will scale to handle multiple conversations reasonably well.
- **Future consideration:** Consider pagination for large turn lists (100+ conversations)

---

*Concerns audit: 2026-04-17*