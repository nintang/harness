---
phase: 2
slug: multi-model-routing
title: Multi-Model Routing
goal: Add Gemini, mention-based target resolution, and live streaming updates across the IPC boundary.
wave: 2
depends_on:
  - "01"
requirements:
  - ROUTE-01
  - ROUTE-02
  - ROUTE-03
must_haves:
  truths:
    - Gemini participates in the same adapter and turn engine path as the other models.
    - @gpt, @claude, @gemini, and @all resolve to structured model targets before Rust dispatches a turn.
    - Rust streams chunks back to React as model output arrives.
  artifacts:
    - path: src-tauri/src/adapters.rs
      provides: Gemini adapter and adapter registry
      min_lines: 180
    - path: src-tauri/src/orchestrator.rs
      provides: Target resolution and streaming orchestration
      min_lines: 200
    - path: src/chat/useChat.ts
      provides: Frontend listener for streamed response events
      min_lines: 160
    - path: src/chat/types.ts
      provides: Streaming and target-resolution data contracts
      min_lines: 140
  key_links:
    - from: src/chat/Composer.tsx
      to: target parser in useChat
      via: @mention parsing before invoke("send_message")
    - from: src-tauri/src/orchestrator.rs
      to: src/chat/useChat.ts
      via: harness:response stream events
    - from: src/chat/MessageThread.tsx
      to: streaming response state
      via: partial chunk rendering
---
# Phase 2 Plan

<task type="auto">
<files>
src-tauri/src/adapters.rs
src-tauri/src/orchestrator.rs
src/services.ts
</files>
<action>
Add the Gemini adapter and the target resolver that translates @gpt, @claude, @gemini, and @all into the structured routing inputs the Rust orchestrator uses.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm target resolution only dispatches the models explicitly requested by the user.
</manual>
</verify>
<done>
Gemini is wired into the adapter layer and mention-based routing produces the right target set.
</done>
</task>

<task type="auto">
<files>
src-tauri/src/lib.rs
src-tauri/src/orchestrator.rs
src/chat/useChat.ts
src/chat/types.ts
</files>
<action>
Emit streaming response chunks from Rust and subscribe to them in the React hook so the UI can update while a model is still generating output.
</action>
<verify>
<automated>cargo check --manifest-path src-tauri/Cargo.toml</automated>
<manual>Confirm the frontend receives model_stream updates without waiting for the full response to finish.
</manual>
</verify>
<done>
Model output flows from Rust to React as streamed chunks instead of only final responses.
</done>
</task>

<task type="auto">
<files>
src/chat/MessageThread.tsx
src/chat/ResponseBubble.tsx
src/chat/Turn.tsx
src/chat/Composer.tsx
</files>
<action>
Update the chat UI to show partial responses, speaker lineage, and reply references so live streaming feels like a shared conversation instead of isolated answers.
</action>
<verify>
<automated>npm run build</automated>
<manual>Confirm partial responses remain readable and threaded while chunks are still arriving.
</manual>
</verify>
<done>
The UI presents streamed, multi-speaker conversation updates with clear reply context.
</done>
</task>
