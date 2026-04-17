# Project: Harness

**Type:** Desktop Application (Multi-AI Service Broadcast Tool)
**Created:** 2026-04-17

## What This Is

A desktop application that lets users broadcast a single prompt to multiple AI services (ChatGPT, Claude, Gemini) simultaneously and see responses from all services in one unified interface.

## Context

This is a brownfield project - the initial implementation already exists. The codebase uses Tauri v2 with a React 19 frontend and embeds AI service webviews directly. Users must be signed into each service in the embedded webviews.

## Why This Matters

- **Productivity:** Compare AI responses side-by-side without copy-pasting between tabs
- **Unified Experience:** Single interface for multi-AI workflow
- **Desktop Native:** Lives in system tray, proper window management

## Core Value

Users can enter one prompt and receive responses from ChatGPT, Claude, and Gemini in parallel, with the ability to compare answers from multiple AI providers in a single view.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Multi-webview architecture | Each AI service runs in its own Tauri webview for isolation | Implemented |
| DOM-based auth detection | No OAuth integration needed, works with existing sessions | Implemented |
| Rust backend for webview management | Tauri 2 provides mature multi-webview support | Implemented |
| No persistence layer | v1 scope - in-memory chat only | Implemented |

## Requirements

### Validated

- Multi-service webview embedding - ChatGPT, Claude, Gemini in separate webviews
- Service selection via sidebar - click to switch between services
- Prompt broadcast - send one prompt to multiple services simultaneously
- Response display - show AI responses in scrollable message bubbles
- Auth status detection - detect signed-in state via DOM presence
- Sign-in gate - require all services authenticated before allowing chat
- New chat reset - navigate each service to fresh conversation

### Active

- [ ] Chat history persistence - save/restore conversation across app restarts
- [ ] Copy response - copy individual AI responses to clipboard
- [ ] Rate limiting protection - queue prompts to prevent service throttling
- [ ] Error recovery - retry failed service webviews without full restart
- [ ] Offline mode - work with subset of available services
- [ ] Improved DOM selector resilience - handle service UI changes gracefully

### Out of Scope

- OAuth integration - stick with DOM-based auth detection
- Local AI models - only cloud AI services
- Mobile support - desktop-only for now

---

*Last updated: 2026-04-17 after initialization*

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via /gsd-transition):
1. Requirements invalidated? - Move to Out of Scope with reason
2. Requirements validated? - Move to Validated with phase reference
3. New requirements emerged? - Add to Active
4. Decisions to log? - Add to Key Decisions
5.  What This Is still accurate? - Update if drifted

**After each milestone** (via /gsd-complete-milestone):
1. Full review of all sections
2. Core Value check - still the right priority?
3. Audit Out of Scope - reasons still valid?
4. Update Context with current state
