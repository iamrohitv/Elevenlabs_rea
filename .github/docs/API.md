# API Reference (local app)

Base URL: `http://127.0.0.1:5173` (override with `HOST` and `PORT` env vars).

## HTTP API

### `GET /api/health`

```json
{
  "ok": true,
  "name": "elevenlabs-rea",
  "tts": "msedge-tts",
  "stt": "Xenova/whisper-small",
  "sttHindi": "onnx-community/whisper-hindi-small-ONNX"
}
```

### `GET /api/voices`

Returns the free Edge Read Aloud voice list.

```json
{
  "default": "en-US-AriaNeural",
  "count": 309,
  "voices": [
    { "name": "en-US-AriaNeural", "label": "Microsoft Aria Online (Natural) - English (United States)", "gender": "Female", "locale": "en-US" }
  ]
}
```

### `POST /api/tts`

Request (JSON):

```json
{
  "text": "Hello world",
  "voice": "auto",
  "gender": "any",
  "rate": "+0%",
  "pitch": "+0Hz",
  "volume": "+0%",
  "autoTag": false
}
```

- `text` required, max 5000 characters.
- `voice` optional. `"auto"` (also used when `voice` is missing) detects the
  language of the text and picks a matching voice, for example Hindi text gives
  `hi-IN-SwaraNeural`. A voice name such as `en-US-AriaNeural` keeps that voice.
- `gender` optional: `"female"`, `"male"`, or `"any"` (default). With an auto
  voice it picks a matching voice of that gender (Hindi male gives
  `hi-IN-MadhurNeural`, English male gives `en-US-GuyNeural`). If a language has
  no voice of that gender, the best voice of the language is used.
  Response headers: `x-voice` (voice used), `x-language` (detected language),
  `x-voice-auto` (`true` when the voice came from the text), `x-tags`
  (valid bracket tags applied to the audio, comma separated).
- `rate` and `pitch` accept values like `+10%`, `+5Hz`, or plain numbers.
- `autoTag`: when `true`, expression tags are added automatically before speech.
  The web UI has an **Auto Add Audio Tags** button that calls `POST /api/tag` and
  puts the tagged text into the text box.
- Expression tags can be written in `text`: `[neutral] [calm] [happy] [excited]
  [sad] [angry] [whisper] [surprised] [scared] [laughs] [sighs]`. Each tag
  changes speed, pitch and volume for the text after it (for example
  `[excited]` is faster, higher and louder; `[whisper]` is slower, lower and much
  quieter; `[sad]` is slower, lower and softer). Tags are not spoken. Common
  aliases work too: `[laugh]`, `[sigh]`, `[surprise]`, `[cry]`, `[fear]`,
  `[joy]`, `[quiet]`.
- Response: `200 audio/mpeg` (MP3 bytes). Errors: `400`/`413`/`500` with `{ "error": "..." }`.

### `POST /api/tag`

Adds expression tags to text without making audio.

```json
{ "text": "Wow, this is amazing! I am so sad today." }
```

Response:

```json
{
  "tagged": "[excited] Wow, this is amazing! [sad] I am so sad today.",
  "tags": ["excited", "sad"]
}
```

Every sentence gets one tag. The API first looks for feeling words in English,
Hinglish and Hindi (for example `like`, `amazing`, `happy`, `not feeling well`,
`वाह`, `गुस्सा`, `दुखी`, `पसंद`, `नापसंद`, `ठीक`, `खुश`, `pasand`, `udaas`).
Feeling words count more than punctuation. If a sentence has no feeling words,
the punctuation decides: `!` gives `excited`, `?` gives `surprised`, and a
plain statement gives `calm`. Existing valid tags are kept.

### `POST /api/detect`

Detects the language of text and returns the matching TTS voice. No audio is made.

```json
{ "text": "नमस्ते, आप कैसे हैं?", "gender": "female" }
```

Response:

```json
{ "language": "hi", "voice": "hi-IN-SwaraNeural", "gender": "female" }
```

Detection is local and keyless. It checks Unicode script ranges first
(Devanagari, Arabic, Cyrillic, Japanese, Chinese, and more), then common
words for Latin-script languages, including Hinglish.

### `POST /api/stt?language=auto`

- Body: raw audio/video bytes (max 100 MB), any format ffmpeg can read.
- `language`: Whisper language code (default `auto` = detect the spoken language
  from the first 30 seconds).
- Hindi (`hi`) uses the Hindi fine-tuned model
  `onnx-community/whisper-hindi-small-ONNX`. Audio is split at silence so each
  sentence is transcribed separately. Hindi text gets Devanagari punctuation
  (`।` for statements, `?` for questions) and repeated words are removed.
- SRT cues use standard sequential numbering and `HH:MM:SS,mmm` timestamps. Long
  text is split at sentence ends or word boundaries, and each cue has at most
  two lines of about 42 characters.
- Response:

```json
{
  "text": "Testing the HTTP text to speech endpoint.",
  "txt": "Testing the HTTP text to speech endpoint.\n",
  "srt": "1\n00:00:00,000 --> 00:00:03,000\nTesting the HTTP text to speech endpoint.\n",
  "segments": [{ "text": "Testing the HTTP text to speech endpoint.", "start": 0, "end": 3 }],
  "duration": 3.84,
  "model": "Xenova/whisper-small",
  "language": "en",
  "languageAuto": true
}
```

### Static files

`GET /` serves `public/index.html`; `/app.js` and `/style.css` are served from `public/`.

## CLI

```bash
node src/cli.mjs voices [--json]

node src/cli.mjs tts "text" \
  [--voice en-US-AriaNeural] [--gender male|female] \
  [--rate +0%] [--pitch +0Hz] [--volume +0%] \
  [--auto-tag] [--out speech.mp3]

node src/cli.mjs stt <audio-file> [--language auto|<code>] [--out prefix]
```

- `tts --voice auto` (the default) detects the text language and picks a voice;
  pass a voice name such as `en-US-AriaNeural` to force one.
- `stt --out prefix` writes `prefix.txt` and `prefix.srt`.
- `stt` without `--out` prints the text and SRT to stdout.
- `stt` prints the detected language when `--language auto` (the default).
- `tts --auto-tag` adds expression tags and prints the tagged text.
- `tts --gender male` or `--gender female` picks a voice of that gender when
  `--voice auto` is used. It prints `Tags applied: ...` when the text has tags.

## Environment variables

| Variable | Default | Use |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `5173` | Port |
| `REA_STT_MODEL` | `Xenova/whisper-small` | Whisper model id (`Xenova/whisper-base` is faster but romanizes Hindi) |
| `REA_STT_DETECT_MODEL` | `Xenova/whisper-tiny` | Fast model used only to detect the spoken language |
| `REA_STT_HINDI_MODEL` | `onnx-community/whisper-hindi-small-ONNX` | Hindi fine-tuned Whisper model used when the language is `hi` |
