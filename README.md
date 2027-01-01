# ElevenLabs REA — Free TTS & STT

Own free **text-to-speech (MP3)** and **speech-to-text (TXT + SRT)** app, built
after using REA to study how ElevenLabs converts text into speech with
different voices and languages.

## Features

- **Two TTS engines**: **Gemini TTS** (`gemini-3.8-flash-tts`, free API key, 30
  voices, real audio tags and style prompts, Hindi and many languages) and
  **Microsoft Edge Read Aloud** (309 voices in 142 languages, no key). **Auto**
  uses Gemini when `GEMINI_API_KEY` is set and Edge otherwise. The default voice
  option **Auto detect language from text** detects the text language (English,
  Hindi, Hinglish, Spanish, and more) and picks a matching voice for you. Pick
  **Voice gender** (Any, Female, Male) to filter voices and the auto choice, or
  choose a voice, speed and pitch; play and download the MP3.
- **Audio tags on TTS (ElevenLabs v3 style)**: write tags like `[excited]`,
  `[sad]`, `[angry]`, `[whisper]`, `[curious]`, `[sarcastic]`, `[nervous]`,
  `[tired]`, `[crying]`, `[proud]`, `[exhales sharply]`, `[short pause]` right
  before the words to change, or click **Auto Add Audio Tags** to place them
  before the matching clause. Auto-tag adds `[short pause]` between sentences
  and keeps plain narrative sentences untagged. With Gemini, each tag becomes a
  real style prompt or vocal sound (`<short pause>`, `<exhales>`, `<laugh>`,
  ...); with Edge, each tag changes speed, pitch and volume, and pause tags add
  real silence. The applied tags are shown after generation. Common aliases like
  `[laugh]`, `[whisper]` and `[surprise]` also work.
- **Speech to Text → TXT + SRT**: local Whisper model, free and offline after the
  first download. Upload any audio/video file ffmpeg can read. The spoken
  language is auto-detected by default, or you can pick it by hand. Hindi uses a
  Hindi fine-tuned model with clean Devanagari punctuation. SRT output uses
  standard timestamps and short cues of at most two lines.
- **Web UI** with two tabs and **CLI** for scripts.

## Run

```bash
npm install
cp .env.example .env
# put a free Gemini key (https://aistudio.google.com/apikey) in .env for Gemini TTS
npm start
# open http://127.0.0.1:5173
```

Without `GEMINI_API_KEY` the app still works with Edge voices. The Gemini free
tier allows about 3 requests per minute. Google uses free-tier text and audio
to improve its products.

CLI examples:

```bash
node src/cli.mjs tts "Hello from my own free voice." --out hello.mp3
node src/cli.mjs tts "नमस्ते, आप कैसे हैं?" --out hi.mp3   # auto-picks a Hindi voice
node src/cli.mjs tts "Hello there" --gender male --out male.mp3  # male voice
node src/cli.mjs tts "Wow, this is amazing! I am so sad." --auto-tag --out tagged.mp3
node src/cli.mjs tts "[thoughtful] Hello there. [whisper] Keep it down." --engine gemini --out gemini.mp3
node src/cli.mjs stt hello.mp3 --out hello
```

## Deploy on Vercel

Live app: https://vani-studio-blush.vercel.app (Vercel project `vani-studio`).

- `src/server.mjs` is the Vercel Node server entrypoint. It exports the
  default HTTP server; Vercel starts it. Locally the same file listens on
  `127.0.0.1:5173`.
- `vercel.json` sets a 120 s function limit, includes `ffmpeg-static`, and
  serves `/` from `public/index.html`. `.vercelignore` skips `rea/`, `.cache/`
  and `.github/` on upload.
- Set `GEMINI_API_KEY` in the Vercel project environment (Production and
  Preview). Without it the app uses Edge voices.
- TTS works on Vercel with both Gemini and Edge. STT stays local only: the
  Whisper model does not fit in a Vercel function, so `/api/stt` returns 503
  on Vercel. Run `npm start` on your computer for STT.
- Deploy again with `vercel deploy --prod --yes`.

## How it works

- ElevenLabs flow (from REA research): `POST /v1/text-to-speech/{voice_id}` with
  `text`, `model_id` (default `eleven_multilingual_v2`), `language_code`,
  `voice_settings` and `output_format` (default `mp3_44100_128`); voices come
  from the voices endpoint. Full evidence in
  [.github/docs/ELEVENLABS_ANALYSIS.md](.github/docs/ELEVENLABS_ANALYSIS.md).
- This rebuild: same client → API → audio logic, but with free engines —
  Gemini TTS (real audio tags, free key) or Microsoft Edge Read Aloud for TTS,
  and local Whisper for STT.

## Docs

Start at [.github/README.md](.github/README.md).

- [Change log](.github/docs/CHANGES.md) (every change with IST time)
- [Work logs](.github/docs/logs/)
- [Architecture](.github/docs/ARCHITECTURE.md)
- [API](.github/docs/API.md)
- [ElevenLabs analysis](.github/docs/ELEVENLABS_ANALYSIS.md)
- [Security](.github/docs/SECURITY.md)

## Notes

- The local `rea/` folder is the REA tool checkout; it is git-ignored.
- The server binds to `127.0.0.1` with no auth. Do not expose it to the internet as-is.
- STT uses `Xenova/whisper-small` (about 250 MB), `Xenova/whisper-tiny` for
  language detection (about 75 MB), and for Hindi the fine-tuned
  `onnx-community/whisper-hindi-small-ONNX` (about 405 MB). Total first download
  is about 0.7 GB. On 4 CPU cores a short English clip takes about 1 minute;
  Hindi takes about 10–13 seconds per spoken sentence. Set
  `REA_STT_MODEL=Xenova/whisper-base` for faster non-Hindi runs, but small
  models write Hindi in Latin script.
- With Gemini TTS, tags are real direction: a sustained tag becomes the turn
  style (for example `[whisper]` -> "whispering in a hushed voice") and vocal
  tags become inline sounds (`<exhales>`, `<laugh>`, `<short pause>`).
  With Edge, tags are strong voice changes (speed, pitch, volume): for example
  `[excited]` is fast and loud, `[whisper]` is slow and quiet, and `[pause]`
  inserts silence. Edge has no real laugh, sigh or whisper style.
