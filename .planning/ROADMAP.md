# Roadmap: Harness

**Project:** Harness
**Created:** 2026-04-17

## Overview

| Metric | Value |
|--------|-------|
| Total Phases | 3 |
| Total Requirements | 13 |
| Phase Granularity | Standard |

## Phase Map

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|-------------------|
| 1 | Persistence | Add chat history persistence across app restarts | PERSIST-01, PERSIST-02, PERSIST-03 | 3 criteria |
| 2 | Response Features | Add copy response and error recovery UI | COPY-01, COPY-02, RETRY-01, RETRY-02 | 4 criteria |
| 3 | Resilience | Add rate limiting, offline mode, DOM resilience | RATE-01, RATE-02, OFFLINE-01, OFFLINE-02, DOM-01, DOM-02 | 6 criteria |

## Phase Details

**Phase 1: Persistence**
Goal: Users can close and reopen the app with conversation history intact.

Requirements:
- [ ] PERSIST-01: User can close and reopen app with conversation history intact
- [ ] PERSIST-02: Chat history persists in localStorage
- [ ] PERSIST-03: App loads previous conversation on startup

Success criteria:
1. Close app ? reopen ? previous turns visible
2. Send prompt ? refresh ? responses preserved
3. Empty state shown for new users

---

**Phase 2: Response Features**
Goal: Quick copy to clipboard and retry failed services.

Requirements:
- [ ] COPY-01: User can click to copy individual AI responses to clipboard
- [ ] COPY-02: Response bubble shows visual feedback on successful copy
- [ ] RETRY-01: User can retry failed service webview without full app restart
- [ ] RETRY-02: Failed service shows retry option in sidebar

Success criteria:
1. Click copy button ? text in clipboard
2. Toast shows  Copied! on success
3. Click retry ? service webview reinitializes
4. Sidebar shows retry state for failed services

---

**Phase 3: Resilience**
Goal: Robust operation under network issues and service UI changes.

Requirements:
- [ ] RATE-01: Composer is disabled while prompt is sending
- [ ] RATE-02: Queue prompts in rapid succession
- [ ] OFFLINE-01: App works when only subset of services available
- [ ] OFFLINE-02: User can manually enable/disable services
- [ ] DOM-01: Auth detection has fallback timeout
- [ ] DOM-02: Manual auth refresh option available

Success criteria:
1. Rapid clicks don't result in duplicate prompts
2. Can use app when one service is down
3. Can manually check auth status
4. Auth recovery works after service logout

---

## Notes

- Phase 1 is highest impact per research
- Phase 2 adds quick wins
- Phase 3 addresses technical debt
- No testing framework detected - consider adding tests in Phase 1 or Phase 2
