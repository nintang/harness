# Codebase Structure

**Analysis Date:** 2026-04-17

## Directory Layout

harness/
├── src/                    # React frontend (TypeScript)
│   ├── chat/               # Chat feature module
│   ├── components/         # Reusable UI components
│   ├── hooks/             # Custom React hooks
│   ├── assets/            # Static assets
│   ├── App.tsx            # App root component
│   ├── App.css            # App styles
│   ├── main.tsx           # React entry point
│   ├── services.ts        # Service definitions
│   └── devBridge.ts       # Dev bridge frontend
├── src-tauri/             # Rust backend (Tauri v2)
│   ├── src/
│   │   ├── lib.rs         # Main lib + commands + INIT_SCRIPT
│   │   ├── main.rs        # Entry point
│   │   └── dev_bridge.rs  # Dev HTTP server (debug only)
│   ├── Cargo.toml         # Rust dependencies
│   └── tauri.conf.json    # Tauri configuration
├── package.json            # Node dependencies
├── tsconfig.json           # TypeScript config
└── vite.config.ts          # Vite build config

## Directory Purposes

**src/chat/:**
- Purpose: Chat feature - broadcast prompt to multiple AIs
- Contains: Chat.tsx, Composer.tsx, MessageThread.tsx, Turn.tsx, ResponseBubble.tsx, UserBubble.tsx, ServiceToggleBar.tsx, types.ts, useChat.ts
- Key files: src/chat/Chat.tsx, src/chat/useChat.ts

**src/components/:**
- Purpose: Layout and navigation UI components
- Contains: Sidebar.tsx, NavBar.tsx, SignInGate.tsx, ServiceButton.tsx

**src/hooks/:**
- Purpose: Shared state management hooks
- Contains: useActiveService.ts, useAuthStatus.ts

**src-tauri/src/:**
- Purpose: Tauri application logic
- Contains: lib.rs (commands + state), main.rs (entry), dev_bridge.rs (debug HTTP)
- Key files: src-tauri/src/lib.rs

## Key File Locations

**Entry Points:**
- src/main.tsx: React app bootstrap
- src/App.tsx: Root component with layout
- src-tauri/src/main.rs: Tauri app bootstrap

**Configuration:**
- src/services.ts: Service definitions (id, name, url, logo)
- src-tauri/tauri.conf.json: Tauri window + capabilities config

**Core Logic:**
- src/chat/useChat.ts: Chat state management (ViewModel)
- src/hooks/useActiveService.ts: Service selection + webview management
- src/hooks/useAuthStatus.ts: Auth state from webview events
- src-tauri/src/lib.rs: Tauri commands + injected scripts

## Naming Conventions

**Files:**
- PascalCase for components: Sidebar.tsx, NavBar.tsx, Chat.tsx
- camelCase for hooks: useAuthStatus.ts, useActiveService.ts, useChat.ts
- camelCase for utilities: devBridge.ts, services.ts
- PascalCase for types: types.ts contains Turn, ResponseState, ServiceId

**Directories:**
- Lowercase: src/chat/, src/components/, src/hooks/

**Components:**
- Function components with PascalCase: export function Sidebar(...)
- Props type using PascalCase + Props suffix: type Props = { ... }

## Where to Add New Code

**New Feature (chat-related):**
- Primary code: src/chat/
- Tests: N/A (no test framework configured)

**New Component/Module:**
- UI components: src/components/
- Feature logic: src/chat/ or new feature folder under src/

**New Hook:**
- Implementation: src/hooks/

**Tauri Command:**
- Implementation: src-tauri/src/lib.rs (add to invoke_handler)

## Special Directories

**src/assets/:**
- Purpose: Static assets (React SVG)
- Generated: No
- Committed: Yes

**src-tauri/icons/:**
- Purpose: App icons (PNG, ICO, ICNS)
- Generated: No (seeded by Tauri init)
- Committed: Yes

**src-tauri/capabilities/:**
- Purpose: Tauri permission declarations
- Generated: Partially (default.json exists)
- Committed: Yes

---

*Structure analysis: 2026-04-17*
