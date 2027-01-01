# ElevenLabs REA — Free TTS & STT

Own free **text-to-speech (MP3)** and **speech-to-text (TXT + SRT)** app, built
after using REA to study how ElevenLabs converts text into speech with
different voices and languages.

## Features

- **Text to Speech → MP3**: 309 free Microsoft Edge voices in 142 languages, no API key.
  The default voice option **Auto detect language from text** detects the text
  language (English, Hindi, Hinglish, Spanish, and more) and picks a matching
  voice for you. Pick **Voice gender** (Any, Female, Male) to filter voices and
  the auto choice, or choose a voice, speed and pitch; play and download the MP3.
- **Audio tags on TTS (ElevenLabs v3 style)**: write tags like `[excited]`,
  `[sad]`, `[angry]`, `[whisper]`, `[curious]`, `[sarcastic]`, `[nervous]`,
  `[tired]`, `[crying]`, `[proud]`, `[exhales sharply]`, `[short pause]` right
  before the words to change, or click **Auto Add Audio Tags** to place them
  before the matching clause. Auto-tag adds `[short pause]` between sentences
  and keeps plain narrative sentences untagged. Each tag clearly changes speed,
  pitch and volume for that part of the speech, pause tags add real silence, and
  tagged speech joins with short natural gaps. The applied tags are shown after
  generation. Common aliases like `[laugh]`, `[whisper]` and `[surprise]` also
  work.
- **Speech to Text → TXT + SRT**: local Whisper model, free and offline after the
  first download. Upload any audio/video file ffmpeg can read. The spoken
  language is auto-detected by default, or you can pick it by hand. Hindi uses a
  Hindi fine-tuned model with clean Devanagari punctuation. SRT output uses
  standard timestamps and short cues of at most two lines.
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
node src/cli.mjs tts "नमस्ते, आप कैसे हैं?" --out hi.mp3   # auto-picks a Hindi voice
node src/cli.mjs tts "Hello there" --gender male --out male.mp3  # male voice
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
- Audio tags are strong voice changes (speed, pitch, volume): for example
  `[excited]` is fast and loud, `[whisper]` is slow and quiet, and `[pause]`
  inserts silence. Microsoft Edge Read Aloud has no real laugh, sigh or whisper
  style, so those tags change the voice instead of adding real sounds.
