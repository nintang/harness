# Feature Landscape

**Domain:** Desktop Application (Multi-AI Service Broadcast Tool)
**Researched:** 2026-04-17

## Table Stakes (Existing)

Features the app already has - users expect these:

| Feature | Status | Complexity |
|---------|--------|------------|
| Multi-service webview embedding | Implemented | High |
| Service selection via sidebar | Implemented | Low |
| Prompt broadcast to selected services | Implemented | Medium |
| Response display in message bubbles | Implemented | Low |
| Auth status detection per service | Implemented | Medium |
| Sign-in gate before chat | Implemented | Low |

## Improvements to Prioritize

These address technical debt and gaps:

| Feature | Value | Complexity | Notes |
|---------|-------|-----------|-------|
| Chat history persistence | Save/restore across restarts | Medium | Fixes major pain point |
| Copy response button | Quick copy to clipboard | Low | Easy win |
| Rate limiting protection | Queue prompts | Medium | Prevents service throttling |
| Error recovery | Retry failed webviews | Low | High impact |

## Differentiation (Future)

Features that could set the app apart:

| Feature | Value Proposition | Complexity |
|---------|----------------|-------------|
| Service comparison view | Side-by-side diffing | High |
| Prompt templates | Reusable prompts | Medium |
| Keyboard shortcuts | Power user efficiency | Low |

## Anti-Features to Avoid

| Why Avoid | Alternative |
|----------|------------|
| OAuth integration | DOM-based auth is simpler |
| Local AI models | Cloud services only for now |
| Mobile support | Desktop-first focus |

## Phase Mapping

Phase 1: Focus on persistence + copy features (stable, high value)
Phase 2: Error recovery + rate limiting (reliability improvements)

## Sources

- Codebase analysis
- User pain points from CONCERNS.md
