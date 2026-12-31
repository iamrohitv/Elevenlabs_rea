# Change Log (IST)

Every change is listed with the IST time it was made and the commit type.
Format: `YYYY-MM-DD HH:MM IST` — followed by the conventional commit summary.

## 2026-12-31

| Time (IST) | Type | Change |
| --- | --- | --- |
| 17:50–18:00 | `chore` | Set up local REA checkout in `rea/` (deps, submodules, Windows native addon, portable Node 24.24.0). Not committed: `rea/` is git-ignored. |
| 18:14 | `chore` | Init git repo, add `origin`, commit `.gitignore` (`rea/`). |
| 18:14–18:17 | `chore` | Start REA source build; install app dependencies (`msedge-tts`, `@huggingface/transformers`, `ffmpeg-static`). |
| 18:22 | `feat` | Add TTS, STT and SRT modules (`src/tts.mjs`, `src/stt.mjs`, `src/srt.mjs`). |
| 18:23 | `feat` | Add CLI (`src/cli.mjs`). |
| 18:24 | `test` | Verify TTS → MP3 (67,392 bytes) and STT → TXT + SRT on the same file. |
| 18:27 | `feat` | Add HTTP server and API (`src/server.mjs`). |
| 18:29 | `feat` | Add web UI markup and styles (`public/index.html`, `public/style.css`). |
| 18:31 | `feat` | Add web UI logic (`public/app.js`). |
| 18:32 | `test` | Verify HTTP API: English + Hindi TTS (MP3), English + Hindi STT (TXT, SRT), 309 voices / 142 locales. |
| 18:34 | `chore` | Expand `.gitignore` with `node_modules/`, `.cache/`, logs. |
| 18:36 | `chore` | Install published `rea-agents@7.1.0` into `rea/.runtime` (matches native addon; used for analysis). |
| 18:35–18:46 | `docs` | Run REA on elevenlabs.io: web bundle analysis, page inspection, script export, API reference capture. Evidence saved under `.cache/rea/`. |
| 21:15 | `docs` | Add `.github/README.md` and the docs folder (this change log, architecture, analysis, API, policies, templates, logs). |
| 21:20 | `docs` | Add root `README.md` with quick start and docs links. |
| 21:22 | `docs` | Split work into individual conventional commits and push `main` to `origin`. |
| 22:02 | `fix` | STT: auto-detect spoken language with the Whisper model (Transformers.js defaults to English). Default `language=auto` in API, "Auto detect language" in UI, detected language in CLI output. |
| 22:05–22:21 | `feat` | TTS expression tags: `src/tags.mjs` (tags + auto-tag rules), per-tag rate/pitch/volume in `src/tts.mjs` (one Edge request per tag run, MP3 parts joined), `POST /api/tag`, UI auto-tag checkbox and tagged text view, CLI `--auto-tag`. |
| 22:22 | `docs` | Update API, architecture, README and work log for STT auto-detect and TTS expression tags. |
| 22:55–23:00 | `feat` | TTS: replace the auto-tag checkbox with an **Auto Add Audio Tags** button that writes the tagged text into the input box. |
| 23:00–23:10 | `fix` | STT: default model changed to `Xenova/whisper-small` (Devanagari Hindi, better accuracy). Language detection now uses the fast `Xenova/whisper-tiny` detector (`REA_STT_DETECT_MODEL`). Downloaded `whisper-base` and `whisper-small` models for testing. |
| 23:10 | `docs` | Update API, architecture, README and work log for the tag button and whisper-small STT. |

| 23:40 | `docs` | Remove PR template file from the private repo and update contributing steps and log. |
