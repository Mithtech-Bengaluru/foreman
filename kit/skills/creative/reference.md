# creative: reference

Rare rules and lessons. Generated from `kit/rules/` and `kit/lessons/`; edit those files, not this one.

## Rules
- V03: Save each speech master under `$TTS_OUTPUT/<product>/<lang>/<set>/` and add a README row for a new product. Keep masters as FLAC. Delete a WAV only after a sample-for-sample check. Keep serving MP3s in the product repo; never commit masters.
- V05: Render VoiceStudio sets only through `000-marketing/narration/tools/voicestudio/batch.py`. A generator only writes a job.json. Read `LEARNINGS.md` beside it first and add a dated line for each finding.
- V06: English: speak sentence by sentence at 150 wpm. Hinglish: one take per line at natural pace, Devanagari with English work words in Latin, casual register; never send Roman Hinglish. Captions stay English.
- V07: Use no expression tags unless the owner asks for one on a line. Keep the first passing take. Never slow a finished clip. Never mute breaths.
- V08: Add a misread term to `respell-en.json` or `respell-hi.json`, not to a generator. Run `verify.py` before you call a set done, and send the owner a sample before a release.

## Lessons
- OG10: Owner rule: save every brag or promo video in the coding root folder 000.Video. Use one subfolder per repo, never inside a repo. Brag and promo videos sat inside project folders as untracked promo_video folders, up to 369 MB per repo.
