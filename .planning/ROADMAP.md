# Roadmap: Harness

**Project:** Harness
**Created:** 2026-04-17
**Updated:** 2026-04-17

## Overview

Harness is a multi-model conversational desktop app where ChatGPT, Claude, and Gemini participate in a shared conversation, reference each other's answers, and refine outputs collaboratively.

**Stack:** Tauri (Rust) + React + TypeScript

| Metric | Value |
|--------|-------|
| Total Phases | 3 |
| Total Requirements | 11 |
| Phase Granularity | Standard |

## Phase Map

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | Core Orchestration | Rust owns the conversation store, sequential turns, and IPC boundary | ORCH-01 through ORCH-04 | 4 criteria |
| 2 | Multi-Model Routing | Add Gemini, @mentions, and streaming turn delivery | ROUTE-01 through ROUTE-03 | 3 criteria |
| 3 | Conversational Intelligence | Add looping, context shaping, and role specialization | LOOP-01 through LOOP-04 | 4 criteria |

## Phase Details

**Phase 1: Core Orchestration**
Goal: Rust becomes the source of truth for conversation state and sequential model turns.

Requirements:
- [ ] ORCH-01: Rust stores active conversations and message metadata in memory with DashMap.
- [ ] ORCH-02: Shared message schema includes speaker, content, targets, references, and timestamp.
- [ ] ORCH-03: Sequential turn engine routes user prompts through GPT and Claude in order.
- [ ] ORCH-04: React submits structured payloads through Tauri IPC and renders the threaded conversation.

Success criteria:
1. User input is stored in conversation state.
2. Sequential model turns are scheduled by Rust.
3. React renders speaker, target, and reference metadata.
4. The frontend never calls model APIs directly.

---

**Phase 2: Multi-Model Routing**
Goal: Add Gemini, model mentions, and live streaming updates across the IPC boundary.

Requirements:
- [ ] ROUTE-01: Gemini participates in the same adapter and turn engine path as the other models.
- [ ] ROUTE-02: @gpt, @claude, @gemini, and @all resolve to structured model targets.
- [ ] ROUTE-03: Rust streams model chunks to React as they arrive.

Success criteria:
1. Gemini can respond in the shared conversation.
2. Mentioned targets only wake the requested models.
3. The UI shows partial responses while they stream.
4. Broadcast mode can still fan out to all models.

---

**Phase 3: Conversational Intelligence**
Goal: Models can continue a loop, receive better context, and adopt explicit roles.

Requirements:
- [ ] LOOP-01: Turn engine can continue model-to-model conversation until a stop condition is reached.
- [ ] LOOP-02: Context builder keeps a sliding window and summarizes older messages.
- [ ] LOOP-03: Role specialization templates make models behave as Builder, Critic, and Optimizer.
- [ ] LOOP-04: Structured memory tracks facts, decisions, and open questions for later turns.

Success criteria:
1. Conversation loops stop on max turns, no-new-information, or confidence thresholds.
2. Older context is summarized instead of dumped wholesale.
3. Each model can be prompted with a distinct role.
4. Shared memory preserves key decisions for later turns.

---

## Architecture Reference

```
React (UI)
   ->
Tauri IPC (invoke / events)
   ->
Rust Core (Orchestrator)
   ├── Conversation Store (DashMap)
   ├── Model Adapter Trait
   ├── Context Builder
   ├── Turn Engine
   └── Orchestrator Loop
        ->
   External LLM APIs
```

## Notes

- This roadmap replaces the older broadcast-only framing.
- Rust owns orchestration; React stays focused on UI.
- Phase 1 is sequential-only MVP behavior.
- Phase 2 adds Gemini, mention routing, and streaming.
- Phase 3 adds the collaborative loop and context management needed for the architecture doc.
