# Domain Pitfalls

**Domain:** Desktop Application (Multi-AI Service Broadcast Tool)
**Researched:** 2026-04-17

## Critical Pitfalls

### 1. DOM Selector Fragility
**What goes wrong:** Auth detection breaks when AI services update their UI
**Root cause:** Hardcoded selectors like #prompt-textarea
**Consequences:** Users stuck at sign-in gate
**Prevention:** Add health check, timeout fallback

### 2. Response Polling Performance
**What goes wrong:** setInterval(tick, 400) runs continuously
**Root cause:** No idle detection
**Consequences:** Unnecessary CPU usage in background
**Prevention:** Pause observer when no active responses

## Moderate Pitfalls

### 3. One-Way Auth Latch
**What goes wrong:** signed_in is latched forever
**Consequences:** Security issue - app thinks signed out user is signed in
**Prevention:** Add manual refresh button

### 4. No Graceful Service Failure
**What goes wrong:** Single service failure blocks entire app
**Consequences:** Must restart app for one service
**Prevention:** Retry individual services

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|------------|---------------|------------|
| Persistence | JSON serialization errors | use try/catch, fallback to defaults |
| Copy feature | Large responses | Truncate in clipboard, full in storage |
| Rate limiting | Race condition on send | Disable composer while sending |

## Sources

- Codebase CONCERNS.md analysis
- Tauri v2 multi-webview issues (GitHub)
