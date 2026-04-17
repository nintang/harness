# Research Summary: Harness

**Domain:** Desktop Application (Multi-AI Service Broadcast Tool)
**Researched:** 2026-04-17
**Overall confidence:** HIGH

## Executive Summary

A Tauri v2 + React 19 desktop app that broadcasts prompts to ChatGPT, Claude, and Gemini in parallel. Current stack is sound. Key improvements needed: chat persistence (critical), DOM selector resilience, error recovery.

## Key Findings

**Stack:** Tauri 2.x (unstable multi-webview), React 19.1.0, Vite 7.0.4, TypeScript 5.8.3. No framework changes needed.

**Architecture:** Multi-webview with injected scripts. Rust backend manages webview lifecycle. React handles UI.

**Critical pitfall:** Hardcoded DOM selectors for auth detection will break when AI services update UI.

## Implications for Roadmap

Based on research, recommended phase structure:

1. **Phase 1: Persistence & Polish** - Add chat history persistence, copy response, error recovery
   - Addresses: Major gaps from CONCERNS.md
   - Leverages: Simple localStorage, no new libraries

2. **Phase 2: Resilience** - Improved DOM selectors, rate limiting, offline mode
   - Addresses: Technical debt risks
   - Builds on: Phase 1 improvements

**Phase ordering rationale:**
- Persistence is highest user impact (CONCERNS.md shows no persistence is critical gap)
- Copy and error recovery are quick wins
- DOM selector work requires understanding current implementation first

**Research flags for phases:**
- Phase 1: Standard patterns, research already done
- Phase 2: May need deeper DOM selector research (depends on service update frequency)

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Current stack is sound, no changes needed |
| Features | HIGH | Based on existing codebase gaps |
| Architecture | HIGH | Tauri v2 multi-webview is stable pattern |
| Pitfalls | MEDIUM | Some findings from web research, not all verified against codebase |

## Gaps to Address

- None identified - research covered the improvement areas adequately

## Files Created

| File | Purpose |
|------|---------|
| .planning/research/STACK.md | Technology recommendations |
| .planning/research/FEATURES.md | Feature landscape |
| .planning/research/ARCHITECTURE.md | Architecture patterns |
| .planning/research/PITFALLS.md | Domain pitfalls |
| .planning/research/SUMMARY.md | Executive synthesis |

## Sources

- Codebase analysis: .planning/codebase/
- Tauri v2 process model documentation (2025-02-22)
- React state management in 2025 (DeveloperWay, 2025-09-25)
- React state persistence patterns (DEV Community, 2025-04-26)
- Tauri v2 multi-webview GitHub issues
