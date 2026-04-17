# Requirements: Harness

**Project:** Harness
**Created:** 2026-04-17
**Updated:** 2026-04-17

## Phase 1: Core Orchestration

- [ ] **ORCH-01**: Rust stores active conversations and message metadata in memory with DashMap.
- [ ] **ORCH-02**: Shared message schema includes speaker, content, targets, references, and timestamp.
- [ ] **ORCH-03**: Sequential turn engine routes user prompts through GPT and Claude in order.
- [ ] **ORCH-04**: React submits structured payloads through Tauri IPC and renders the threaded conversation.

## Phase 2: Multi-Model Routing

- [ ] **ROUTE-01**: Gemini participates in the same adapter and turn engine path as the other models.
- [ ] **ROUTE-02**: @gpt, @claude, @gemini, and @all resolve to structured model targets.
- [ ] **ROUTE-03**: Rust streams model chunks to React as they arrive.

## Phase 3: Conversational Intelligence

- [ ] **LOOP-01**: Turn engine can continue model-to-model conversation until a stop condition is reached.
- [ ] **LOOP-02**: Context builder keeps a sliding window and summarizes older messages.
- [ ] **LOOP-03**: Role specialization templates make models behave as Builder, Critic, and Optimizer.
- [ ] **LOOP-04**: Structured memory tracks facts, decisions, and open questions for later turns.

## Out of Scope

| Feature | Reason |
|---------|--------|
| OAuth integration | DOM-based auth detection is simpler and more maintainable |
| Local AI models | Cloud services only for now |
| Mobile support | Desktop-only for this product |
| Multiple windows | Single window is sufficient for MVP |

## Traceability

| Requirement | Phase |
|-------------|-------|
| ORCH-01 | 1 |
| ORCH-02 | 1 |
| ORCH-03 | 1 |
| ORCH-04 | 1 |
| ROUTE-01 | 2 |
| ROUTE-02 | 2 |
| ROUTE-03 | 2 |
| LOOP-01 | 3 |
| LOOP-02 | 3 |
| LOOP-03 | 3 |
| LOOP-04 | 3 |

---

*Requirements updated: 2026-04-17*
