# Requirements: Harness

**Project:** Harness
**Created:** 2026-04-17

## v1 Requirements (Phase 1: Persistence & Polish)

### Chat Persistence
- [ ] **PERSIST-01**: User can close and reopen app with conversation history intact
- [ ] **PERSIST-02**: Chat history persists in localStorage
- [ ] **PERSIST-03**: App loads previous conversation on startup

### Response Features
- [ ] **COPY-01**: User can click to copy individual AI responses to clipboard
- [ ] **COPY-02**: Response bubble shows visual feedback on successful copy

### Error Recovery
- [ ] **RETRY-01**: User can retry failed service webview without full app restart
- [ ] **RETRY-02**: Failed service shows retry option in sidebar

## v2 Requirements (Phase 2: Resilience)

### Rate Limiting
- [ ] **RATE-01**: Composer is disabled while prompt is sending
- [ ] **RATE-02**: Queue prompts in rapid succession

### Offline Mode
- [ ] **OFFLINE-01**: App works when only subset of services available
- [ ] **OFFLINE-02**: User can manually enable/disable services

### DOM Resilience
- [ ] **DOM-01**: Auth detection has fallback timeout
- [ ] **DOM-02**: Manual auth refresh option available

## Out of Scope

| Feature | Reason |
|---------|--------|
| OAuth integration | DOM-based auth is simpler and more maintainable |
| Local AI models | Cloud services only, no local LLM needed |
| Mobile support | Desktop-only for this product |
| Multiple windows | Single window is sufficient for MVP |

## Traceability

| Requirement | Phase | Feature File Reference |
|-------------|-------|---------------------|
| PERSIST-01 | 2 | |
| PERSIST-02 | 2 | |
| PERSIST-03 | 2 | |
| COPY-01 | 2 | |
| COPY-02 | 2 | |
| RETRY-01 | 2 | |
| RETRY-02 | 2 | |
| RATE-01 | 3 | |
| RATE-02 | 3 | |
| OFFLINE-01 | 3 | |
| OFFLINE-02 | 3 | |
| DOM-01 | 3 | |
| DOM-02 | 3 | |
