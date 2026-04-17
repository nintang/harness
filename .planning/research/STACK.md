# Technology Stack

**Project:** Harness
**Domain:** Desktop Application (Multi-AI Service Broadcast Tool)
**Researched:** 2026-04-17

## Current Stack (from codebase)

| Technology | Version | Purpose | Notes |
|------------|---------|---------|-------|
| React | 19.1.0 | UI framework | Current |
| Tauri | 2.x | Desktop app framework | Uses unstable feature for multi-webview |
| Vite | 7.0.4 | Build tool | |
| TypeScript | 5.8.3 | Type safety | |

## Recommendations for Phase 1

### Core Framework - No Change Needed
The current stack is sound. Focus on stability improvements rather than framework changes.

### Persistence Layer (New Requirement)
| Technology | Purpose | When to Use |
|------------|---------|-------------|
| localStorage | Simple chat history | v1 - MVP persistence |
| useSyncExternalStore | Cross-tab sync | If multi-window support added later |
| IndexedDB | Large datasets | If conversation history grows large |

### State Management
For this app, no additional library needed. The app is small and React 19 hooks handle all state. Custom usePersistentState hook recommended:
- Simple useState + useEffect pattern
- No external dependencies
- No Redux/Zustand needed for this scope

## Sources

- Tauri v2 process model documentation (2025-02-22)
- React state management in 2025 (DeveloperWay, 2025-09-25)
- React state persistence patterns (DEV Community, 2025-04-26)
