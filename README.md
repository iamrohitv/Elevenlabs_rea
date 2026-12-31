# ElevenLabs REA — Free TTS & STT

Own free **text-to-speech (MP3)** and **speech-to-text (TXT + SRT)** app, built
after using REA to study how ElevenLabs converts text into speech with
different voices and languages.

## Features

- **Text to Speech → MP3**: 309 free Microsoft Edge voices in 142 languages, no API key.
  Pick voice, speed and pitch; play and download the MP3.
- **Expression tags on TTS**: write tags like `[excited]`, `[sad]`, `[angry]`,
  `[whisper]`, `[happy]`, `[laughs]` or `[sighs]` in the text, or click
  **Auto Add Audio Tags** to add them to your text before you generate. Each tag
  changes speed, pitch and volume for that part of the speech.
- **Speech to Text → TXT + SRT**: local Whisper model, free and offline after the
  first download. Upload any audio/video file ffmpeg can read. The spoken
  language is auto-detected by default, or you can pick it by hand.
- **Web UI** with two tabs and **CLI** for scripts.

## Run

```bash
npm install
npm start
# open http://127.0.0.1:5173
```

CLI examples:

```bash
node src/cli.mjs tts "Hello from my own free voice." --out hello.mp3
node src/cli.mjs tts "Wow, this is amazing! I am so sad." --auto-tag --out tagged.mp3
node src/cli.mjs stt hello.mp3 --out hello
```

## How it works

- ElevenLabs flow (from REA research): `POST /v1/text-to-speech/{voice_id}` with
  `text`, `model_id` (default `eleven_multilingual_v2`), `language_code`,
  `voice_settings` and `output_format` (default `mp3_44100_128`); voices come
  from the voices endpoint. Full evidence in
  [.github/docs/ELEVENLABS_ANALYSIS.md](.github/docs/ELEVENLABS_ANALYSIS.md).
- This rebuild: same client → API → audio logic, but with free engines —
  Microsoft Edge Read Aloud for TTS and local Whisper for STT.

## Docs

Start at [.github/README.md](.github/README.md).

- [Change log](.github/docs/CHANGES.md) (every change with IST time)
- [Work logs](.github/docs/logs/)
- [Architecture](.github/docs/ARCHITECTURE.md)
- [API](.github/docs/API.md)
- [ElevenLabs analysis](.github/docs/ELEVENLABS_ANALYSIS.md)
- [Contributing](.github/docs/CONTRIBUTING.md) · [Code of conduct](.github/docs/CODE_OF_CONDUCT.md) · [Security](.github/docs/SECURITY.md) · [Support](.github/docs/SUPPORT.md)

## Notes

- The local `rea/` folder is the REA tool checkout; it is git-ignored.
- The server binds to `127.0.0.1` with no auth. Do not expose it to the internet as-is.
- STT uses `Xenova/whisper-small` (about 250 MB download) and a small
  `Xenova/whisper-tiny` model for language detection (about 40 MB).
  Whisper-small writes Hindi in Devanagari script. It is slower on CPU (about
  1 minute for a short clip). Set `REA_STT_MODEL=Xenova/whisper-base` for
  faster runs, but small models write Hindi in Latin script.
- Expression tags are voice changes (speed, pitch, volume). Microsoft Edge
  Read Aloud has no real laugh, sigh or whisper sound.
