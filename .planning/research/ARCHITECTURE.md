# Architecture Patterns

**Domain:** Desktop Application (Multi-AI Service Broadcast Tool)
**Researched:** 2026-04-17

## Current Architecture (from codebase)

Multi-webview desktop application with MVVM-like separation:

- **Frontend (React):** src/ - User interface, state management
- **Backend (Rust):** src-tauri/ - Webview lifecycle, IPC routing
- **Injected Scripts:** JS embedded in Rust - DOM interaction

## Patterns to Preserve

### Service Selection Flow
User clicks ? invoke(show_service) ? Rust positions webviews ? React updates state

### Broadcast Flow
User types ? invoke(send_to_services) ? Rust emits event ? Injected script types+clicks

## Patterns to Add

### Persistence Layer
`
ChatState (localStorage)
    ?
useChat hook loads on mount
    ?
useEffect saves on change
`
- Simple hook pattern, no library
- Debounce writes (500ms)
- Handle quota errors gracefully

### Error Recovery Pattern
`
service_webview_state: { loading | ready | error }
    ?
UI shows retry button when error
    ?
invoke(retry_service) recreates webview
`

## Scalability Considerations

| Scale | Approach |
|-------|----------|
| 10-50 conversations | localStorage fine |
| 100+ conversations | Add pagination, IndexedDB |
| Multiple windows | Share via webview events |

## Sources

- Tauri v2 multi-webview example
- React state persistence patterns (2025)
