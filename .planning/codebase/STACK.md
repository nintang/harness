# Technology Stack

**Analysis Date:** 2026-04-17

## Languages

**Primary:**
- TypeScript 5.8.3 - Frontend code in src/
- Rust (2021 edition) - Backend in src-tauri/

**Secondary:**
- JavaScript/JSX - React components in src/

## Runtime

**Environment:**
- Node.js 20+ (Vite dev server)
- WebView2 (Windows) / WebKit (macOS) - Tauri webview runtime

**Package Manager:**
- npm 10+
- Lockfile: package-lock.json present

## Frameworks

**Core:**
- React 19.1.0 - UI framework
- Tauri 2.x - Desktop app framework (Rust backend)
- Vite 7.0.4 - Build tool and dev server

**Testing:**
- Not detected

**Build/Dev:**
- @vitejs/plugin-react 4.6.0 - React Fast Refresh support

## Key Dependencies

**Frontend (package.json):**
- react 19.1.0 - UI library
- react-dom 19.1.0 - React DOM renderer
- @tauri-apps/api ^2 - Tauri IPC and window APIs
- @tauri-apps/plugin-opener ^2 - URL opening support

**Frontend Dev:**
- @types/react 19.1.8 - TypeScript types
- @types/react-dom 19.1.6 - TypeScript types
- typescript ~5.8.3 - Type checking
- vite 7.0.4 - Build tool
- @tauri-apps/cli ^2 - Tauri CLI

**Backend (src-tauri/Cargo.toml):**
- tauri 2 (with unstable feature) - Desktop framework
- tauri-plugin-opener 2 - URL opening
- serde 1 (with derive) - Serialization
- serde_json 1 - JSON handling

**Backend Dev Dependencies (debug builds only):**
- axum 0.8 - HTTP server for dev bridge
- tokio 1 - Async runtime
- tokio-stream 0.1 - Stream utilities
- dashmap 6 - Concurrent hash map
- futures-util 0.3 - Async utilities

## Configuration

**Frontend:**
- tsconfig.json - TypeScript config with strict mode, ES2020 target
- tsconfig.node.json - Config for vite.config.ts
- vite.config.ts - Vite config with Tauri-specific server settings (port 1420, HMR on port 1421)

**Backend:**
- src-tauri/tauri.conf.json - Tauri app config:
  - Window: 1200x800 (min 800x600)
  - Product name: Harness
  - Bundle targets: all
  - CSP: null (disabled)

**Build Commands:**
- npm run dev - Start Vite dev server
- npm run build - Run TypeScript check + Vite build
- npm run tauri - Tauri CLI entry point

## Platform Requirements

**Development:**
- Node.js 20+
- Rust 1.70+
- Tauri CLI 2.x

**Production:**
- Windows (WebView2) or macOS (WebKit)
- Bundled as .exe, .dmg, .app via Tauri

---

*Stack analysis: 2026-04-17*
