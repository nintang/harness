<!-- GSD:project-start source:PROJECT.md -->
## Project

**Project: Harness**

A desktop application that lets users broadcast a single prompt to multiple AI services (ChatGPT, Claude, Gemini) simultaneously and see responses from all services in one unified interface.

**Core Value:** Users can enter one prompt and receive responses from ChatGPT, Claude, and Gemini in parallel, with the ability to compare answers from multiple AI providers in a single view.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->
## Technology Stack

## Languages
- TypeScript 5.8.3 - Frontend code in src/
- Rust (2021 edition) - Backend in src-tauri/
- JavaScript/JSX - React components in src/
## Runtime
- Node.js 20+ (Vite dev server)
- WebView2 (Windows) / WebKit (macOS) - Tauri webview runtime
- npm 10+
- Lockfile: package-lock.json present
## Frameworks
- React 19.1.0 - UI framework
- Tauri 2.x - Desktop app framework (Rust backend)
- Vite 7.0.4 - Build tool and dev server
- Not detected
- @vitejs/plugin-react 4.6.0 - React Fast Refresh support
## Key Dependencies
- react 19.1.0 - UI library
- react-dom 19.1.0 - React DOM renderer
- @tauri-apps/api ^2 - Tauri IPC and window APIs
- @tauri-apps/plugin-opener ^2 - URL opening support
- @types/react 19.1.8 - TypeScript types
- @types/react-dom 19.1.6 - TypeScript types
- typescript ~5.8.3 - Type checking
- vite 7.0.4 - Build tool
- @tauri-apps/cli ^2 - Tauri CLI
- tauri 2 (with unstable feature) - Desktop framework
- tauri-plugin-opener 2 - URL opening
- serde 1 (with derive) - Serialization
- serde_json 1 - JSON handling
- axum 0.8 - HTTP server for dev bridge
- tokio 1 - Async runtime
- tokio-stream 0.1 - Stream utilities
- dashmap 6 - Concurrent hash map
- futures-util 0.3 - Async utilities
## Configuration
- tsconfig.json - TypeScript config with strict mode, ES2020 target
- tsconfig.node.json - Config for vite.config.ts
- vite.config.ts - Vite config with Tauri-specific server settings (port 1420, HMR on port 1421)
- src-tauri/tauri.conf.json - Tauri app config:
- npm run dev - Start Vite dev server
- npm run build - Run TypeScript check + Vite build
- npm run tauri - Tauri CLI entry point
## Platform Requirements
- Node.js 20+
- Rust 1.70+
- Tauri CLI 2.x
- Windows (WebView2) or macOS (WebKit)
- Bundled as .exe, .dmg, .app via Tauri
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Convention analysis
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## Pattern Overview
- Tauri v2 manages multiple webviews (one per AI service)
- React 19 frontend with hooks-based state management
- Event-driven communication between Rust backend and React frontend
- Service injection pattern for DOM manipulation in external webviews
## Layers
- Purpose: User interface, state management, event handling
- Location: src/
- Contains: Components, hooks, chat logic
- Depends on: @tauri-apps/api for IPC
- Used by: Tauri main window
- Purpose: Webview lifecycle, window positioning, IPC routing
- Location: src-tauri/src/
- Contains: Tauri commands, app state, injected scripts
- Depends on: tauri, serde, tokio (dev bridge)
- Used by: React frontend via invoke/events
- Purpose: DOM interaction in external AI service pages
- Location: Embedded in src-tauri/src/lib.rs as INIT_SCRIPT constant
- Contains: Auth detection, prompt injection, response observation
- Depends on: Tauri event API in webview context
## Data Flow
## Key Abstractions
- Purpose: Represents conversation state across multiple AI services
- Location: src/chat/types.ts
- Pattern: Immutable state with functional updates
- Purpose: Interface returned by useChat hook (MVVM ViewModel)
- Location: src/chat/useChat.ts
- Pattern: Hook exposing methods + state to view
- Purpose: Mutable runtime state shared across commands
- Location: src-tauri/src/lib.rs
- Pattern: Mutex wrapped in tauri state
- Purpose: Type-safe service identification
- Location: src/chat/types.ts, src/services.ts, src/hooks/useAuthStatus.ts
- Values: chatgpt, claude, gemini
## Entry Points
- Location: src/main.tsx
- Triggers: Tauri loads main window with React app
- Responsibilities: React root render, dev bridge installation (dev only)
- Location: src/App.tsx
- Triggers: App component mounts
- Responsibilities: Layout (Sidebar + Content), auth gating, chat mounting
- Location: src-tauri/src/main.rs -> harness_lib.run()
- Triggers: OS launches executable
- Responsibilities: Tauri builder setup, command registration, app run
## Error Handling
- Try/catch around invoke calls with console.error logging
- Alert for user-actionable errors (e.g., Enable at least one service)
- Return Result<T, String> for all commands
- Errors propagate as error strings to frontend invoke
- try/catch in prompt sending with error event emission
- Timeout handling (20s for response, 180s max wait)
## Cross-Cutting Concerns
- Console.log in React for state changes
- Console in injected scripts for debugging
- Dev bridge console mirror streams to HTTP endpoint
- Service ID validation via TypeScript types
- Rust validates URL parsing and webview existence
- DOM-based detection (prompt input presence)
- Latching logic prevents transient sign-out from disrupting UI
<!-- GSD:architecture-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd:profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
