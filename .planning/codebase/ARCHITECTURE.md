# Architecture
**Analysis Date:** 2026-04-17

## Pattern Overview

**Overall:** Multi-webview desktop application with MVVM-like separation

**Key Characteristics:**
- Tauri v2 manages multiple webviews (one per AI service)
- React 19 frontend with hooks-based state management
- Event-driven communication between Rust backend and React frontend
- Service injection pattern for DOM manipulation in external webviews
test content

## Layers

**Frontend (React/TypeScript):**
- Purpose: User interface, state management, event handling
- Location: src/
- Contains: Components, hooks, chat logic
- Depends on: @tauri-apps/api for IPC
- Used by: Tauri main window

**Backend (Rust/Tauri):**
- Purpose: Webview lifecycle, window positioning, IPC routing
- Location: src-tauri/src/
- Contains: Tauri commands, app state, injected scripts
- Depends on: tauri, serde, tokio (dev bridge)
- Used by: React frontend via invoke/events

**Injected Scripts (JavaScript):**
- Purpose: DOM interaction in external AI service pages
- Location: Embedded in src-tauri/src/lib.rs as INIT_SCRIPT constant
- Contains: Auth detection, prompt injection, response observation
- Depends on: Tauri event API in webview context

## Data Flow

**Service Selection Flow:**
1. User clicks sidebar item (Sidebar.tsx)
2. useActiveService hook calls invoke(show_service, { id })
3. Rust show_service command positions webviews (active fills content, others 0x0)
4. Rust emits nothing; React updates activeId state

**Broadcast Chat Flow:**
1. User types prompt in Composer.tsx
2. useChat hook calls invoke(send_to_services, { turnId, prompt, services })
3. Rust emits harness:send event to each service webview
4. Injected script in each webview: types prompt, clicks send, observes DOM, emits harness:response
5. React useChat listens to harness:response, updates turn response state

**Auth Status Flow:**
1. Each service webview loads, injected script runs
2. Script detects sign-in state via DOM selector presence
3. Script emits harness:auth-status event
4. React useAuthStatus hook listens, updates auth state
5. SignInGate component gates chat UI until all services signed in

## Key Abstractions

**ChatState:**
- Purpose: Represents conversation state across multiple AI services
- Location: src/chat/types.ts
- Pattern: Immutable state with functional updates

**ChatController:**
- Purpose: Interface returned by useChat hook (MVVM ViewModel)
- Location: src/chat/useChat.ts
- Pattern: Hook exposing methods + state to view

**AppState (Rust):**
- Purpose: Mutable runtime state shared across commands
- Location: src-tauri/src/lib.rs
- Pattern: Mutex wrapped in tauri state

**ServiceId:**
- Purpose: Type-safe service identification
- Location: src/chat/types.ts, src/services.ts, src/hooks/useAuthStatus.ts
- Values: chatgpt, claude, gemini

## Entry Points

**Frontend Entry:**
- Location: src/main.tsx
- Triggers: Tauri loads main window with React app
- Responsibilities: React root render, dev bridge installation (dev only)

**App Root:**
- Location: src/App.tsx
- Triggers: App component mounts
- Responsibilities: Layout (Sidebar + Content), auth gating, chat mounting

**Tauri Entry:**
- Location: src-tauri/src/main.rs -> harness_lib.run()
- Triggers: OS launches executable
- Responsibilities: Tauri builder setup, command registration, app run

## Error Handling

**Frontend:**
- Try/catch around invoke calls with console.error logging
- Alert for user-actionable errors (e.g., Enable at least one service)

**Rust Commands:**
- Return Result<T, String> for all commands
- Errors propagate as error strings to frontend invoke

**Injected Scripts:**
- try/catch in prompt sending with error event emission
- Timeout handling (20s for response, 180s max wait)

## Cross-Cutting Concerns

**Logging:**
- Console.log in React for state changes
- Console in injected scripts for debugging
- Dev bridge console mirror streams to HTTP endpoint

**Validation:**
- Service ID validation via TypeScript types
- Rust validates URL parsing and webview existence

**Authentication:**
- DOM-based detection (prompt input presence)
- Latching logic prevents transient sign-out from disrupting UI

---

*Architecture analysis: 2026-04-17*
