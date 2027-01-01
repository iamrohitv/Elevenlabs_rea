# ElevenLabs REA

Free text-to-speech (MP3) and speech-to-text (TXT + SRT) web app. It was built after using **REA** to study how ElevenLabs converts text into speech with different voices and languages.

- **TTS**: Gemini TTS (`gemini-3.8-flash-tts`, free key, 30 voices, real audio tags and style prompts) or Microsoft Edge Read Aloud voices (no key, 309 voices in 142 languages), MP3 output.
- **STT**: local Whisper model (Transformers.js) — free, no API key, offline after the first model download, TXT + SRT output.
- **Web UI**: plain HTML/CSS/JS served by a small Node server.
- **CLI**: scriptable TTS and STT from the terminal.

## Quick start

```bash
npm install
cp .env.example .env   # optional: add a free GEMINI_API_KEY for Gemini TTS
npm start
# open http://127.0.0.1:5173
```

First STT run downloads the free Whisper models (about 0.7 GB for English and
Hindi) into `node_modules/@huggingface/transformers/.cache`.

### CLI

```bash
node src/cli.mjs voices --json
node src/cli.mjs tts "Hello from my own free voice." --voice en-US-AriaNeural --out hello.mp3
node src/cli.mjs tts "[thoughtful] Hello there. [whisper] Keep it down." --engine gemini --out gemini.mp3
node src/cli.mjs tts "नमस्ते" --voice hi-IN-SwaraNeural --out hi.mp3
node src/cli.mjs stt hello.mp3 --out hello        # writes hello.txt + hello.srt
node src/cli.mjs stt hello.mp3 --language hi      # pick spoken language
```

## Repository layout

| Path | Purpose |
| --- | --- |
| `package.json` | Project metadata and dependencies |
| `src/tts.mjs` | TTS engine switch, voice resolution, Edge TTS via `msedge-tts` |
| `src/gemini.mjs` | Gemini TTS engine (tags to style prompts and vocal tags, MP3 output) |
| `src/lang.mjs` | Detect text language for TTS voice selection |
| `src/stt.mjs` | Free STT via Whisper + `ffmpeg-static` |
| `src/hindi.mjs` | Hindi transcript punctuation and spacing cleanup |
| `src/srt.mjs` | SRT/TXT builders and timestamp formatting |
| `src/cli.mjs` | Command line interface |
| `src/server.mjs` | HTTP server and JSON/audio API |
| `public/` | Web UI (`index.html`, `app.js`, `style.css`) |
| `.github/` | Repo guide, docs, templates, policies |
| `rea/` | Local REA checkout and tooling — **ignored by git** |

## Documentation

- [Change log](docs/CHANGES.md) — every change with IST time and commit type
- [Work logs](docs/logs/2026-12-31.md) — chronological activity log
- [Architecture](docs/ARCHITECTURE.md) — components and data flow
- [ElevenLabs analysis](docs/ELEVENLABS_ANALYSIS.md) — how ElevenLabs does TTS, with REA evidence
- [API reference](docs/API.md) — local HTTP API and CLI
- [Security policy](docs/SECURITY.md)

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- One commit per task. No large mixed commits.
- Every change is recorded in [docs/CHANGES.md](docs/CHANGES.md) with its IST time.
- `rea/` is a local research tool and is not tracked in this repo.

## Notes

- The server binds to `127.0.0.1` by default. Use `HOST=0.0.0.0` only if you understand the risk; there is no auth.
- Gemini TTS needs internet and a free `GEMINI_API_KEY` in `.env` (about 3 requests per minute; free-tier data is used by Google to improve its products). Edge TTS needs internet and no key. STT runs locally after the model download.
- Text-to-speech auto-detects the text language by default (`voice: "auto"`) and picks a matching voice. Use **Voice gender** (`--gender male|female`) to filter voices and the auto choice; pick a voice in the UI or with `--voice` to force one.
- Audio tags (ElevenLabs v3 style) work on both engines; auto-tag places them before the matching clause and adds `[short pause]` between sentences. Gemini turns tags into real style prompts and vocal sounds; Edge turns them into speed, pitch and volume changes. The applied tags appear in the UI and the `x-tags` response header.
- Speech-to-text auto-detects the spoken language by default; you can also select it in the UI or with `--language`.
- Hindi uses `onnx-community/whisper-hindi-small-ONNX` with silence splitting and Devanagari punctuation.
- Set `REA_STT_MODEL` to change the non-Hindi Whisper model, for example `Xenova/whisper-base` (faster, but romanizes Hindi).
