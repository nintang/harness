---
phase: 3
slug: loop-intelligence
title: Conversational Intelligence
goal: Add the collaborative loop, context shaping, and role specialization needed for models to reason over one another.
wave: 3
depends_on:
  - "02"
requirements:
  - LOOP-01
  - LOOP-02
  - LOOP-03
  - LOOP-04
must_haves:
  truths:
    - The turn engine can continue model-to-model conversation until a stop condition is reached.
    - Older messages are summarized and relevant context is selected per model instead of dumping the whole transcript.
    - Role templates let the models behave as Builder, Critic, and Optimizer.
    - Structured memory keeps facts, decisions, and open questions available for later turns.
  artifacts:
    - path: src-tauri/src/orchestrator.rs
      provides: Loop control and stop-condition evaluation
      min_lines: 220
    - path: src-tauri/src/context.rs
      provides: Sliding-window context builder and summarization helpers
      min_lines: 140
    - path: src-tauri/src/memory.rs
      provides: Structured memory for facts, decisions, and open questions
      min_lines: 120
    - path: src-tauri/src/prompts.rs
      provides: Role-specialized system prompts and turn templates
      min_lines: 120
  key_links:
    - from: src-tauri/src/context.rs
      to: src-tauri/src/adapters.rs
      via: per-model context shaping before send()
    - from: src-tauri/src/memory.rs
      to: src-tauri/src/orchestrator.rs
      via: memory-fed stop-condition and continuation checks
    - from: src-tauri/src/prompts.rs
      to: model adapter calls
      via: Builder/Critic/Optimizer role templates
---
# Phase 3 Plan

<task type="auto">
<files>
src-tauri/src/orchestrator.rs
src-tauri/src/lib.rs
src-tauri/src/prompts.rs
</files>
<action>
Implement the conversational loop and its stop conditions so Rust can continue exchanging turns until max-turn, no-new-information, or confidence thresholds end the run.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm the loop stops cleanly and does not continue after the selected condition is met.
</manual>
</verify>
<done>
Rust can run a bounded collaborative loop instead of only a one-pass sequential exchange.
</done>
</task>

<task type="auto">
<files>
src-tauri/src/context.rs
src-tauri/src/memory.rs
src-tauri/src/orchestrator.rs
</files>
<action>
Build the context builder that keeps a sliding window, summarizes older turns, and feeds the right subset of messages into each model-specific turn.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm newer turns stay raw while older turns are summarized and preserved in structured memory.
</manual>
</verify>
<done>
Per-model context is shaped from a bounded window plus summarized history.
</done>
</task>

<task type="auto">
<files>
src-tauri/src/prompts.rs
src/chat/MessageThread.tsx
src/chat/types.ts
</files>
<action>
Add role specialization templates for Builder, Critic, and Optimizer, then surface the role and memory-driven conversation state in the UI where it helps explain what the models are doing.
</action>
<verify>
<automated>npm run build</automated>
<manual>Confirm the role labels and conversation state remain understandable as the loop evolves.
</manual>
</verify>
<done>
The architecture can express specialized roles and retain the structured memory needed for later turns.
</done>
</task>
