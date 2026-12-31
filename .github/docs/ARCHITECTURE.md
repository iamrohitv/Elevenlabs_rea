# Architecture

## Overview

```
Browser (public/)
   │  fetch /api/voices, /api/tts, /api/tag, /api/stt
   ▼
Node HTTP server (src/server.mjs, 127.0.0.1:5173)
   ├── TTS: src/tts.mjs ──► src/tags.mjs (auto tags + tag parsing)
   │            └──► msedge-tts ──► Microsoft Edge Read Aloud ──► MP3 bytes (parts joined)
   └── STT: src/stt.mjs ──► ffmpeg-static (decode to 16 kHz mono)
                          ├► Whisper language detection (auto) ──► language code
                          └► @huggingface/transformers Whisper (local) ──► text + timestamps
                                                                     └► src/srt.mjs ──► TXT + SRT
```

## Components

| File | Responsibility |
| --- | --- |
| `src/server.mjs` | HTTP server, static files from `public/`, JSON API, request limits, error handling |
| `src/tts.mjs` | Lists free Edge voices (`listVoices`) and synthesizes MP3 (`synthesize`) with expression tags |
| `src/tags.mjs` | Expression tags, prosody values per tag, `autoTagText()` rules and `parseSegments()` |
| `src/stt.mjs` | Decodes audio with ffmpeg, detects spoken language, runs local Whisper, normalizes timed segments |
| `src/srt.mjs` | `formatTimestamp`, `buildSrt`, `buildTxt` |
| `src/cli.mjs` | `voices`, `tts`, `stt` commands for terminal use |
| `public/index.html` | Two-tab UI: Text to Speech, Speech to Text |
| `public/app.js` | Calls the API, fills voice list, plays/downloads MP3, downloads TXT/SRT |
| `public/style.css` | Dark theme, responsive layout |

## TTS flow

1. Page loads: `GET /api/voices` → list of `{name, label, gender, locale}`.
2. User types text, chooses voice (grouped by language), speed and pitch.
   The **Auto Add Audio Tags** button calls `POST /api/tag` and writes the tagged
   text back into the text box, so the user can edit it before generating.
3. `POST /api/tts` with `{text, voice, rate, pitch}`; `text` may contain
   tags like `[excited]` or `[sad]`. The API also accepts `autoTag: true` to tag
   the text on the server.
4. `synthesize()` parses tags into segments, adds each tag's rate/pitch/volume to
   the user values, and makes one Edge Read Aloud request per tag run. The MP3
   parts are joined into one buffer. (Edge rejects 3 or more `<prosody>` nodes in
   one SSML request, so one request per run is used.)
5. Server returns `audio/mpeg`. Browser plays it, shows the tagged text and offers **Download MP3**.

## STT flow

1. User selects an audio/video file and a spoken language (default: auto detect).
2. `POST /api/stt?language=<code>` sends the raw file body (max 100 MB).
3. Server writes a temp file, `transcribeFile()` runs ffmpeg to 16 kHz mono float samples.
   With `language=auto`, `detectLanguage()` runs the fast `whisper-tiny` detector
   on the first 30 s from `<|startoftranscript|>` and picks the highest language
   token. This is needed because Transformers.js Whisper has no built-in language
   detection and falls back to English.
4. The Whisper pipeline runs with the detected language and `return_timestamps: true`.
   Chunks are normalized to `{start, end, text}` segments; `buildSrt()` and `buildTxt()` create outputs.
5. Server returns `{text, txt, srt, segments, duration, model, language, languageAuto}`. Browser shows both boxes and offers download/copy.

## Dependencies

| Package | Version | Use | Cost |
| --- | --- | --- | --- |
| `msedge-tts` | 2.1.1 | Free Edge Read Aloud voices, MP3 output | Free, no key (needs internet) |
| `@huggingface/transformers` | 4.4.0 | Local Whisper STT (ONNX) | Free, no key |
| `ffmpeg-static` | 5.3.0 | Decode any input format to PCM | Bundled binary |
| `onnxruntime-node` (transitive) | 1.31.1 | Whisper inference runtime | Free |

STT model: `Xenova/whisper-small` (q8) by default; override with `REA_STT_MODEL`.
Language detection uses `Xenova/whisper-tiny` (q8); override with `REA_STT_DETECT_MODEL`.
Cache: `node_modules/@huggingface/transformers/.cache/Xenova/whisper-small` (about
250 MB) and `.../whisper-tiny` (about 40 MB).
Notes:
- whisper-small writes Hindi in Devanagari script and is accurate enough for short clips.
- whisper-tiny and whisper-base are faster but write Hindi in Latin script (romanized).
- whisper-small on 4 CPU cores takes about 1 minute for a short clip.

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
- **STT language auto-detect is done in-app**: Whisper in Transformers.js defaults to English; the app reads the Whisper language tokens itself. Users can still pick a language by hand.
- **Expression tags are best-effort**: Edge Read Aloud has no emotion style. Each tag is mapped to speed, pitch and volume changes; real laughs or sighs are not generated. `<break>` and `<mstts:express-as>` are rejected by the free endpoint.
