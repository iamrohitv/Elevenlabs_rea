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

## 2027-01-01

| Time (IST) | Type | Change |
| --- | --- | --- |
| 00:02 | `fix` | TTS auto-tag: add Hindi/Hinglish cues and always tag every sentence (emotion word, else punctuation fallback). |
| 00:05 | `fix` | STT SRT: split long text into cues, max two lines of about 42 characters, sequential numbering, clean non-overlapping `HH:MM:SS,mmm` timing. |
| 00:07 | `feat` | STT Hindi: use `onnx-community/whisper-hindi-small-ONNX`, split audio at silence, add `src/hindi.mjs` punctuation cleanup; downloaded the Hindi model (about 405 MB). |
| 00:08 | `feat` | API health reports the Hindi STT model. |
| 00:09 | `fix` | UI: list the `[neutral]` tag and update the first-download note to about 0.7 GB. |
| 00:10 | `docs` | Update API, architecture, README and logs for auto-tag, Hindi STT and SRT formatting. |

| 00:15 | `docs` | Remove Code of Conduct, Contributing and Support docs and their links (private repo). |

| 00:34 | `fix` | TTS auto-tag: score feeling words in English/Hindi/Hinglish and mood from punctuation instead of falling back to neutral. |

| 00:40 | `feat` | TTS: auto-detect text language and pick a matching voice (`/api/detect`, `voice: "auto"`, UI option and CLI default). |

| 01:05 | `fix` | TTS auto-tag: more feeling words, stronger word score, calm fallback for plain statements. |
| 01:05 | `fix` | TTS tags: stronger audio change per tag, aliases, applied-tags header and UI/CLI display. |
| 01:05 | `feat` | TTS: add male/female voice option (`gender`, UI select, CLI `--gender`). |
| 08:45 | `feat` | TTS: ElevenLabs v3-style audio tags with inline clause-level auto placement, 27 new tags, pause tags `[pause]`/`[short pause]`/`[long pause]` and new feeling-word rules in English/Hindi/Hinglish. |
| 08:45 | `fix` | TTS tagged audio: trim Edge boundary silence, join tagged PCM parts with a 120 ms gap, and encode once so mid-sentence tags no longer create long silences. |
| 08:45 | `docs` | Update UI hint, API, architecture, README and work log for ElevenLabs-style audio tags and smooth joins. |
| 09:06 | `fix` | TTS auto-tag: narrative tag placement with `[short pause]` between sentences, plain sentences stay untagged (no `[calm]` spam), em-dash quote splitting, `[whisper]` on quoted mystery lines, `[thoughtful]` on thinking/calls, `[exhales sharply]` on decisions, `[surprised]` on `दूसरी बार`; add tags `exhales sharply`, `inhales deeply`, `clears throat`, `sniffs`, `coughs`. |
| 09:06 | `docs` | Update UI hint, API, architecture, README and work log for narrative auto-tag placement and new tags. |
| 09:56 | `feat` | TTS: add Gemini TTS engine (`gemini-3.8-flash-tts`) with free `GEMINI_API_KEY`: tags become real style prompts and inline vocal tags (`<exhales>`, `<laugh>`, `<short pause>`), 30 voices, WAV to MP3, engine switch in API/CLI/UI, Edge fallback when no key; `.env.example` and `.env` git-ignore. |
| 09:56 | `docs` | Update README, API, architecture and work log for the Gemini TTS engine and `.env` setup. |
| 10:10 | `test` | Verify real Gemini TTS call (`gemini-3.8-flash-tts`): Hindi auto-tag example returns 200 `audio/mpeg`, 408,096 bytes, 34.0 s, `x-engine: gemini`, `x-voice: Kore`, `x-tags: short pause,thoughtful,whisper,exhales sharply,surprised`. Moved the key from tracked `.env.example` to git-ignored `.env`. |
| 10:35 | `feat` | New studio-style UI under the own name "Vani Studio": left sidebar with "Speak" and "Transcribe" tabs, script card with live character count, settings card, dark theme; all element IDs kept so the existing JS works. |
| 12:46 | `feat` | UI pass 1 and 2: clickable tag chips that insert at the cursor, three sample scripts, engine status badge, animated waveform player, `Ctrl+Enter` generate shortcut, and a Recent takes card (last 8 session takes with player, download, delete, clear all); shorter voice names in takes. |
| 13:10 | `feat` | Deploy on Vercel (`https://vani-studio-blush.vercel.app`): `src/server.mjs` default server export + local listen guard, Vercel env `GEMINI_API_KEY`, `vercel.json`, `.vercelignore`, `allowScripts` for `ffmpeg-static`; STT returns 503 on Vercel (local-only), TTS Gemini + Edge verified live. |
