# Architecture

## Overview

```
Browser (public/)
   │  fetch /api/voices, /api/tts, /api/stt
   ▼
Node HTTP server (src/server.mjs, 127.0.0.1:5173)
   ├── TTS: src/tts.mjs ──► msedge-tts ──► Microsoft Edge Read Aloud ──► MP3 bytes
   └── STT: src/stt.mjs ──► ffmpeg-static (decode to 16 kHz mono)
                          └► @huggingface/transformers Whisper (local) ──► text + timestamps
                                                                     └► src/srt.mjs ──► TXT + SRT
```

## Components

| File | Responsibility |
| --- | --- |
| `src/server.mjs` | HTTP server, static files from `public/`, JSON API, request limits, error handling |
| `src/tts.mjs` | Lists free Edge voices (`listVoices`) and synthesizes MP3 (`synthesize`) |
| `src/stt.mjs` | Decodes audio with ffmpeg, runs local Whisper, normalizes timed segments |
| `src/srt.mjs` | `formatTimestamp`, `buildSrt`, `buildTxt` |
| `src/cli.mjs` | `voices`, `tts`, `stt` commands for terminal use |
| `public/index.html` | Two-tab UI: Text to Speech, Speech to Text |
| `public/app.js` | Calls the API, fills voice list, plays/downloads MP3, downloads TXT/SRT |
| `public/style.css` | Dark theme, responsive layout |

## TTS flow

1. Page loads: `GET /api/voices` → list of `{name, label, gender, locale}`.
2. User types text, chooses voice (grouped by language), speed and pitch.
3. `POST /api/tts` with `{text, voice, rate, pitch}`.
4. `synthesize()` XML-escapes text, builds SSML internally, connects to the Edge Read Aloud WebSocket, requests `audio-24khz-96kbitrate-mono-mp3`.
5. Server returns `audio/mpeg`. Browser plays it and offers **Download MP3**.

## STT flow

1. User selects an audio/video file and a spoken language.
2. `POST /api/stt?language=<code>` sends the raw file body (max 100 MB).
3. Server writes a temp file, `transcribeFile()` runs ffmpeg to 16 kHz mono float samples, then the Whisper pipeline with `return_timestamps: true`.
4. Chunks are normalized to `{start, end, text}` segments; `buildSrt()` and `buildTxt()` create outputs.
5. Server returns `{text, txt, srt, segments, duration, model, language}`. Browser shows both boxes and offers download/copy.

## Dependencies

| Package | Version | Use | Cost |
| --- | --- | --- | --- |
| `msedge-tts` | 2.1.1 | Free Edge Read Aloud voices, MP3 output | Free, no key (needs internet) |
| `@huggingface/transformers` | 4.4.0 | Local Whisper STT (ONNX) | Free, no key |
| `ffmpeg-static` | 5.3.0 | Decode any input format to PCM | Bundled binary |
| `onnxruntime-node` (transitive) | 1.31.1 | Whisper inference runtime | Free |

STT model: `Xenova/whisper-tiny` (q8) by default; override with `REA_STT_MODEL`.
Cache: `node_modules/@huggingface/transformers/.cache/Xenova/whisper-tiny` (about 40 MB).

## Limits and safety

- Server binds to `127.0.0.1`; no authentication. Do not expose it to the internet as-is.
- TTS text limit: 5,000 characters; JSON body limit: 64 KB; audio upload limit: 100 MB.
- Temp upload files are written to the OS temp dir and deleted after transcription.
- No secrets or API keys are stored or required.
- `rea/` is a local research checkout (ignored). The app does not depend on it at runtime.

## Design choices

- **Free and keyless**: Edge Read Aloud for TTS and local Whisper for STT give multi-voice, multi-language output without paid accounts.
- **Same story as ElevenLabs, different engine**: the request shape stays simple (text + voice + language + speed) so it feels like a minimal ElevenLabs TTS flow, but no ElevenLabs API or key is used.
- **No framework**: Node built-in `http` plus plain browser JS keeps dependencies small.
- **Language is explicit for STT**: Whisper in Transformers.js defaults to English; the UI passes the selected language code.
