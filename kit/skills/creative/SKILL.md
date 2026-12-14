---
name: creative
description: Rules for every creative and marketing task (copy, images, video, music, SEO and marketing-health checks) and every voice-over, narration or text-to-speech job. MiniMax does the creative work; every voice-over is VoiceStudio Rani. Use before any marketing, SEO, creative or speech-audio work.
---

# creative

## Before any creative or marketing task
1. Use MiniMax (rule E36). If the `minimax` MCP tools are missing, run `node <kit>/scripts/minimax.mjs doctor`, then `setup`.
2. Work only in the folders listed in `minimax.folders` in `~/.claude/mithtech-kit.local.json`.
3. Check every MiniMax result yourself (facts, brand, TonalDepth colours) before you save or publish it.

## Before you speak a line (voice)
1. Use VoiceStudio Rani for every voice-over (rules V01, V02). MiniMax may draft the script.
2. Find the set folder: `$TTS_OUTPUT/<product>/<lang>/<set>/` (rule V03). Read `$TTS_OUTPUT/README.md` for the product rows.
3. For VoiceStudio, read `000-marketing/narration/tools/voicestudio/LEARNINGS.md` (in the coding root) first (rule V05).

## MiniMax
- Tools: the `minimax` MCP server (image, video, music) and `minimax-search` (`web_search`, `understand_image`). Both start from `node <kit>/scripts/minimax.mjs mcp media|search`; register them with `minimax.mjs setup`, check with `minimax.mjs doctor`.
- Do not use its speech tools (`text_to_audio`, `voice_clone`, `voice_design`): voice is VoiceStudio only (rule V02).
- Save images and video in the owning marketing folder; create the folder first, because the tools refuse a missing one.

## Rules
<!-- kit-rules:creative:start -->
- E36: Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and marketing-health checks. Call the `minimax` and `minimax-search` MCP tools, or `node <kit>/scripts/minimax.mjs mmx ...` for text and search; review and edit the result yourself. Read and write only the marketing folders in `minimax.folders` (local config). Every voice-over goes to VoiceStudio (voice rules).
- V01: The house voice is Rani in VoiceStudio: profile "Rani · VoxCPM2" `6e2a36bd` (engine VoxCPM2). A series first recorded on OmniVoice keeps "Rani · narration" `26abf497` with `VOICESTUDIO_TTS=omnivoice`. Never use `81a051dc` (unstable).
- V02: Make every voice-over in VoiceStudio, including marketing videos and ads. Never use MiniMax speech, voice clone or voice design. MiniMax may write the script; VoiceStudio speaks it.
- V03: Save every speech master under `$TTS_OUTPUT/<product>/<lang>/<set>/`. Add a README row there for a new product. Keep masters as FLAC; delete a WAV only after a sample-for-sample check. Keep serving MP3s in the product repo; never commit masters.
- V05: Render VoiceStudio sets only through `000-marketing/narration/tools/voicestudio/batch.py`; a generator only writes a job.json. Run one render at a time (`.render.lock`). Read `LEARNINGS.md` beside it first and add a dated line for each finding.
- V06: English: speak sentence by sentence at 150 wpm. Hinglish: one take per line at natural pace, Devanagari with English work words in Latin, casual register; never send Roman Hinglish. Captions stay English.
- V07: Use no expression tags unless the owner asks for one on a line. Keep the first passing take. Never slow a finished clip. Never mute breaths.
- V08: Add a misread term to `respell-en.json` or `respell-hi.json`, not to a generator. Run `verify.py` before you call a set done, and send the owner a sample before a release.
<!-- kit-rules:creative:end -->

## Gotchas (from lessons)
<!-- kit-lessons:creative:start -->
<!-- kit-lessons:creative:end -->
