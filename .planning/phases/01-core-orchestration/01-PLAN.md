---
phase: 1
slug: core-orchestration
title: Core Orchestration
goal: Rust owns the conversation store and sequential turn engine, and the React chat view sends structured prompts through Tauri IPC.
wave: 1
depends_on: []
requirements:
  - ORCH-01
  - ORCH-02
  - ORCH-03
  - ORCH-04
must_haves:
  truths:
    - Rust stores the active conversation and turn metadata in memory for the session.
    - The frontend submits structured targets, references, and message content through invoke instead of calling model APIs directly.
    - Sequential GPT -> Claude turns are orchestrated by Rust and rendered as a single conversation thread.
  artifacts:
    - path: src-tauri/src/orchestrator.rs
      provides: Conversation store and sequential turn engine
      min_lines: 140
    - path: src-tauri/src/lib.rs
      provides: Tauri commands and event wiring
      min_lines: 220
    - path: src/chat/useChat.ts
      provides: Frontend view-model for structured prompt submission
      min_lines: 140
    - path: src/chat/types.ts
      provides: Shared message and turn schema
      min_lines: 120
  key_links:
    - from: src/chat/Composer.tsx
      to: invoke("send_message")
      via: structured payload with content, targets, and references
    - from: src-tauri/src/orchestrator.rs
      to: src-tauri/src/lib.rs
      via: command dispatch and event emission
    - from: src/chat/MessageThread.tsx
      to: src/chat/types.ts
      via: render speaker and reply metadata
---
# Phase 1 Plan

<task type="auto">
<files>
src-tauri/src/orchestrator.rs
src-tauri/src/lib.rs
src/chat/types.ts
</files>
<action>
Define the in-memory conversation store, shared message schema, and send_message/get_conversation IPC boundary so Rust owns active conversation state and turn sequencing.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm the Rust command boundary carries speaker, targets, references, and timestamp data end to end.</manual>
</verify>
<done>
The orchestrator can store a conversation and accept structured message payloads from the frontend.
</done>
</task>

<task type="auto">
<files>
src-tauri/src/adapters.rs
src-tauri/src/orchestrator.rs
</files>
<action>
Implement OpenAI and Claude adapters behind a shared Rust abstraction, then connect them to the sequential turn engine so the orchestrator can hand off one model's output to the next model in order.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm the turn engine routes GPT then Claude without React doing any model-specific work.</manual>
</verify>
<done>
Sequential GPT -> Claude orchestration exists behind a provider abstraction.
</done>
</task>

<task type="auto">
<files>
src/chat/useChat.ts
src/chat/Composer.tsx
src/chat/MessageThread.tsx
src/chat/Turn.tsx
</files>
<action>
Wire the React chat view to the new IPC contract, parse structured prompt targets on submit, and render speaker and reference metadata in the threaded conversation UI.
</action>
<verify>
<automated>npm run build</automated>
<manual>Confirm the UI submits structured payloads and shows the resulting multi-speaker thread correctly.
</manual>
</verify>
<done>
The frontend sends structured prompts through Tauri IPC and renders the orchestrated conversation thread.
</done>
</task>
