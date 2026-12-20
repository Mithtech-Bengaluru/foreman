---
name: creative
description: Rules for every creative and marketing task (copy, images, video, music, SEO and marketing-health checks) and every voice-over, narration or text-to-speech job. MiniMax does the creative work; every voice-over is VoiceStudio Rani. Use before any marketing, SEO, creative or speech-audio work.
---

# creative

## Before you start
1. If the `minimax` MCP tools are missing, run `node <kit>/scripts/minimax.mjs doctor`, then `setup`.
2. Check every MiniMax result yourself (facts, brand, TonalDepth colours) before you save or publish it. Create the target folder first: the tools refuse a missing one.
3. Before a voice job, read `$TTS_OUTPUT/README.md` for the product rows, and `voices.md` in this skill folder for the profile ids.

## Rules
<!-- kit-rules:creative:start -->
- E36: Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and marketing-health checks. The session-start `agents:` line can turn a use off. Call the `minimax` and `minimax-search` tools, or `node <kit>/scripts/minimax.mjs mmx ...` for text and search. Review and edit the result yourself. Read and write only the folders in `minimax.folders`.
- V01: The house voice is Rani in VoiceStudio. The profile ids and the OmniVoice exception live in `<kit>/skills/creative/voices.md`.
- V02: Make every voice-over in VoiceStudio, including marketing videos and ads. Never use MiniMax speech, voice clone or voice design. MiniMax may write the script; VoiceStudio speaks it.
- More: 5 rare rules in `reference.md` in this skill folder (V03, V05, V06, V07, V08). Read it when the task touches them.
<!-- kit-rules:creative:end -->

## Gotchas (from lessons)
<!-- kit-lessons:creative:start -->
- Search: before you build and when something fails, search the 1 lessons by topic: `rg -i '<topic>' <kit>/skills/creative/reference.md`.
<!-- kit-lessons:creative:end -->
