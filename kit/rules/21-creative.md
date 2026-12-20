# Creative, marketing and voice
- group: creative
- skill: creative
- purpose: Which tools make text, pictures and voice, and how the voice sounds.

## E36
Use MiniMax for every creative and marketing task except speech: copy, scripts, images, video, music, SEO and marketing-health checks. The session-start `agents:` line can turn a use off. Call the `minimax` and `minimax-search` tools, or `node <kit>/scripts/minimax.mjs mmx ...` for text and search. Review and edit the result yourself. Read and write only the folders in `minimax.folders`.
- title: Use MiniMax for creative work
- why: Owner decisions 2026-12-14: MiniMax is the creative engine and Claude plans and checks; voice stays on VoiceStudio.
- check: minimax.mjs refuses a use that is off

## V01
The house voice is Rani in VoiceStudio. The profile ids and the OmniVoice exception live in `<kit>/skills/creative/voices.md`.
- title: Use the house voice, Rani
- why: One voice across products; the owner picked it by ear.

## V02
Make every voice-over in VoiceStudio, including marketing videos and ads. Never use MiniMax speech, voice clone or voice design. MiniMax may write the script; VoiceStudio speaks it.
- title: Make every voice-over in VoiceStudio
- why: Owner decision 2026-12-14: VoiceStudio is the better voice, runs locally and already holds Rani; one engine keeps one voice.
- check: check-changed.mjs (report only)

## V03
Save each speech master under `$TTS_OUTPUT/<product>/<lang>/<set>/` and add a README row for a new product. Keep masters as FLAC. Delete a WAV only after a sample-for-sample check. Keep serving MP3s in the product repo; never commit masters.
- title: Store voice masters in one place
- why: Owner rule 2026-11-24: one synced voice folder, no masters in git.
- ref: true

## V05
Render VoiceStudio sets only through `000-marketing/narration/tools/voicestudio/batch.py`. A generator only writes a job.json. Read `LEARNINGS.md` beside it first and add a dated line for each finding.
- title: Render voice sets one way
- why: batch.py holds pacing, respellings, trim, loudness and the quality gate.
- ref: true

## V06
English: speak sentence by sentence at 150 wpm. Hinglish: one take per line at natural pace, Devanagari with English work words in Latin, casual register; never send Roman Hinglish. Captions stay English.
- title: Speak English and Hinglish naturally
- why: Owner decisions 2026-10-31, judged by ear.
- ref: true

## V07
Use no expression tags unless the owner asks for one on a line. Keep the first passing take. Never slow a finished clip. Never mute breaths.
- title: Keep the voice natural
- why: Each of these failed an owner listening test.
- ref: true

## V08
Add a misread term to `respell-en.json` or `respell-hi.json`, not to a generator. Run `verify.py` before you call a set done, and send the owner a sample before a release.
- title: Fix misread words and verify
- why: Automatic gates pass clips that a listener rejects.
- ref: true

## V09
Save every brag or promo video in the coding root folder `000.Video`, in one subfolder per repo. Never save one inside a repo.
- title: Keep promo videos in one folder
- why: Brag and promo videos sat inside project folders as untracked files, up to 369 MB per repo.
- ref: true
