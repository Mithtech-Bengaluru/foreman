# Creative, marketing and voice
- group: creative
- skill: creative

## E36
Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and marketing-health checks, unless the session-start `agents:` line turns a use off. Call the `minimax` and `minimax-search` MCP tools, or `node <kit>/scripts/minimax.mjs mmx ...` for text and search; review and edit the result yourself. Read and write only the marketing folders in `minimax.folders` (local config).
- why: Owner decisions 2026-12-14: MiniMax is the creative engine and Claude plans and checks; voice stays on VoiceStudio.
- check: minimax.mjs refuses a use that is off

## V01
The house voice is Rani in VoiceStudio: profile "Rani · VoxCPM2" `6e2a36bd` (engine VoxCPM2). A series first recorded on OmniVoice keeps "Rani · narration" `26abf497` with `VOICESTUDIO_TTS=omnivoice`. Never use `81a051dc` (unstable).
- why: One voice across products; the owner picked it by ear.

## V02
Make every voice-over in VoiceStudio, including marketing videos and ads. Never use MiniMax speech, voice clone or voice design. MiniMax may write the script; VoiceStudio speaks it.
- why: Owner decision 2026-12-14: VoiceStudio is the better voice, runs locally and already holds Rani; one engine keeps one voice.

## V03
Save every speech master under `$TTS_OUTPUT/<product>/<lang>/<set>/`. Add a README row there for a new product. Keep masters as FLAC; delete a WAV only after a sample-for-sample check. Keep serving MP3s in the product repo; never commit masters.
- why: Owner rule 2026-11-24: one synced voice folder, no masters in git.

## V05
Render VoiceStudio sets only through `000-marketing/narration/tools/voicestudio/batch.py`; a generator only writes a job.json. Run one render at a time (`.render.lock`). Read `LEARNINGS.md` beside it first and add a dated line for each finding.
- why: batch.py holds pacing, respellings, trim, loudness and the quality gate.

## V06
English: speak sentence by sentence at 150 wpm. Hinglish: one take per line at natural pace, Devanagari with English work words in Latin, casual register; never send Roman Hinglish. Captions stay English.
- why: Owner decisions 2026-10-31, judged by ear.

## V07
Use no expression tags unless the owner asks for one on a line. Keep the first passing take. Never slow a finished clip. Never mute breaths.
- why: Each of these failed an owner listening test.

## V08
Add a misread term to `respell-en.json` or `respell-hi.json`, not to a generator. Run `verify.py` before you call a set done, and send the owner a sample before a release.
- why: Automatic gates pass clips that a listener rejects.
