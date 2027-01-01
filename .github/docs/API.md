# API Reference (local app)

Base URL: `http://127.0.0.1:5173` (override with `HOST` and `PORT` env vars).

## HTTP API

### `GET /api/health`

```json
{
  "ok": true,
  "name": "elevenlabs-rea",
  "tts": "msedge-tts",
  "ttsEngines": ["gemini", "msedge-tts"],
  "ttsDefault": "msedge-tts",
  "gemini": false,
  "geminiModel": "gemini-3.8-flash-tts",
  "stt": "Xenova/whisper-small",
  "sttHindi": "onnx-community/whisper-hindi-small-ONNX"
}
```

`ttsDefault` is `gemini` when `GEMINI_API_KEY` is set in `.env` or the environment,
otherwise `msedge-tts`. `gemini` shows whether the key is present.

### `GET /api/voices?engine=auto|gemini|edge`

Returns the voice list for the selected engine. `engine` defaults to `auto`
(Gemini when a key is set, else Edge).

```json
{
  "engine": "gemini",
  "default": "Kore",
  "count": 30,
  "voices": [
    { "name": "Kore", "label": "Kore — Firm (female)", "gender": "Female", "locale": "multi" }
  ]
}
```

For Edge (`engine=edge`) the response has 309 voices with language locales, for example
`{ "name": "en-US-AriaNeural", "label": "Microsoft Aria Online (Natural) - English (United States)", "gender": "Female", "locale": "en-US" }`.

### `POST /api/tts`

Request (JSON):

```json
{
  "text": "Hello world",
  "engine": "auto",
  "voice": "auto",
  "gender": "any",
  "rate": "+0%",
  "pitch": "+0Hz",
  "volume": "+0%",
  "autoTag": false
}
```

- `text` required, max 5000 characters.
- `engine` optional: `"auto"` (default), `"gemini"`, or `"edge"`. `auto` uses
  Gemini when `GEMINI_API_KEY` is set and Edge otherwise. Gemini gives real
  audio tags and style prompts (`gemini-3.8-flash-tts`, about 3 requests per
  minute on the free tier); when Gemini is selected without a key the API
  returns `400` with a message that names `GEMINI_API_KEY`. Gemini voices are
  `Kore`, `Puck`, `Charon`, ... (30 voices, all languages), and `voice: "auto"`
  picks `Kore` (female) or `Puck` (male) from `gender`. Edge voice names are
  ignored on Gemini and picked from the text language on Edge.
- `voice` optional. `"auto"` (also used when `voice` is missing) detects the
  language of the text and picks a matching voice, for example Hindi text gives
  `hi-IN-SwaraNeural`. A voice name such as `en-US-AriaNeural` keeps that voice.
- `gender` optional: `"female"`, `"male"`, or `"any"` (default). With an auto
  voice it picks a matching voice of that gender (Hindi male gives
  `hi-IN-MadhurNeural`, English male gives `en-US-GuyNeural`). If a language has
  no voice of that gender, the best voice of the language is used.
  Response headers: `x-engine` (`gemini` or `edge`), `x-voice` (voice used),
  `x-language` (detected language), `x-voice-auto` (`true` when the voice came
  from the text), `x-tags` (valid bracket tags applied to the audio, comma
  separated).
- `rate` and `pitch` accept values like `+10%`, `+5Hz`, or plain numbers.
- `autoTag`: when `true`, audio tags are added inline before the matching clause
  before speech. The web UI has an **Auto Add Audio Tags** button that calls
  `POST /api/tag` and puts the tagged text into the text box.
- Audio tags follow the ElevenLabs v3 style and can be written anywhere in
  `text`, right before the words they should change: `[neutral] [calm] [happy]
  [excited] [sad] [angry] [whisper] [surprised] [scared] [laughs] [sighs]
  [curious] [sarcastic] [tired] [bored] [nervous] [confident] [playful]
  [dramatic] [crying] [disgusted] [relieved] [disappointed] [shy] [flirty]
  [serious] [warm] [proud] [hopeful] [embarrassed] [thoughtful] [confused]
  [annoyed] [frustrated] [yelling] [shouting] [gasps] [chuckles] [giggles]
  [yawns] [groans] [exhales sharply] [inhales deeply] [clears throat] [sniffs]
  [coughs]`. Each tag changes speed, pitch and volume for the text after
  it (for example `[excited]` is faster, higher and louder; `[whisper]` is slower,
  lower and much quieter; `[sad]` is slower, lower and softer; `[curious]` is
  lighter and higher). Tags are not spoken. Common aliases work too: `[laugh]`,
  `[sigh]`, `[surprise]`, `[cry]`, `[fear]`, `[joy]`, `[quiet]`, `[whispers]`,
  `[chuckle]`, `[giggle]`, `[exhale]`, `[breathes out]`, `[inhale]`.
- Pause tags insert real silence on Edge: `[pause]` (350 ms), `[short pause]`
  (180 ms), `[long pause]` (800 ms). Aliases: `[shortpause]`, `[longpause]`,
  `[silence]`.
- With `engine: "gemini"`, tags become real direction: a sustained tag sets the
  turn `speech_metadata.style` (for example `[whisper]` -> `whispering in a
  hushed voice`, `[thoughtful]` -> `thoughtful and reflective`, `[surprised]` ->
  `surprised and astonished`) and vocal tags become inline angle-bracket sounds
  (`[exhales sharply]` -> `<exhales>`, `[laughs]` -> `<laugh>`, `[sighs]` ->
  `<sigh>`, `[coughs]` -> `<cough>`, `[clears throat]` -> `<throat-clearing>`,
  `[inhales deeply]` -> `<breath>`, `[gasps]` -> `<gasp>`, `[yawns]` -> `<yawn>`,
  `[groans]` -> `<groan>`). Pause tags become `<short pause>` / `<long pause>`.
  Each style run is one turn in a single Gemini request; the WAV response is
  converted to 24 kHz mono MP3. A vocal sound plays once per tag run. The
  `rate`, `pitch` and `volume` values are added as style words (speaking faster,
  higher pitch, louder, ...).
- Tagged Edge speech is joined smoothly: extra Edge silence at each tag boundary
  is trimmed and a short 120 ms gap is kept between speech parts.
- Response: `200 audio/mpeg` (MP3 bytes). Errors: `400`/`401`/`413`/`429`/`500`/`502`
  with `{ "error": "..." }`. A Gemini rate-limit error returns `429`; a bad key
  returns `401`.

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

The tag goes right before the clause that has the feeling, like ElevenLabs v3
audio tags, not only at the start of the sentence. For example
`"I went to the market and I was so happy to see him."` becomes
`"I went to the market and [happy] I was so happy to see him."` The API looks
for feeling words and narrative cues in English, Hinglish and Hindi for many
tags (`happy`, `sad`, `excited`, `angry`, `whisper`, `curious`, `sarcastic`,
`nervous`, `confident`, `playful`, `tired`, `bored`, `crying`, `disgusted`,
`relieved`, `disappointed`, `shy`, `proud`, `hopeful`, `confused`, `annoyed`,
`frustrated`, `yelling`, `thoughtful`, `surprised`, `exhales sharply`, ...).
A quoted mystery line after an em dash gets `[whisper]`; a decision or
resignation gets `[exhales sharply]`; `दूसरी बार` / `second time` gets
`[surprised]`; calling someone or thinking gets `[thoughtful]`.
Between sentences, `[short pause]` is added before every sentence that does
not start with a tag. Plain sentences stay untagged. Punctuation adds a tag
only for `!` (`excited`) and `?` (`surprised`). Existing valid tags are kept.

### `POST /api/detect`

Detects the language of text and returns the matching TTS voice. No audio is made.

```json
{ "text": "नमस्ते, आप कैसे हैं?", "gender": "female", "engine": "auto" }
```

Response:

```json
{ "language": "hi", "voice": "hi-IN-SwaraNeural", "gender": "female", "engine": "edge" }
```

With `engine: "gemini"` the voice is a Gemini voice (for example `Kore` for
female, `Puck` for male), and `engine` in the response is `gemini`.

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
node src/cli.mjs voices [--engine auto|gemini|edge] [--json]

node src/cli.mjs tts "text" \
  [--engine auto|gemini|edge] [--voice auto|Kore|en-US-AriaNeural] \
  [--gender male|female] [--rate +0%] [--pitch +0Hz] [--volume +0%] \
  [--auto-tag] [--out speech.mp3]

node src/cli.mjs stt <audio-file> [--language auto|<code>] [--out prefix]
```

- `tts --voice auto` (the default) detects the text language and picks a voice;
  pass a voice name such as `en-US-AriaNeural` to force one.
- `stt --out prefix` writes `prefix.txt` and `prefix.srt`.
- `stt` without `--out` prints the text and SRT to stdout.
- `stt` prints the detected language when `--language auto` (the default).
- `tts --auto-tag` adds audio tags inline before the matching clause and prints the tagged text.
- `tts --gender male` or `--gender female` picks a voice of that gender when
  `--voice auto` is used. It prints `Tags applied: ...` when the text has tags.
- `--engine auto` (the default) uses Gemini when `GEMINI_API_KEY` is set, else
  Edge. `--engine gemini` needs the key; `--engine edge` uses Edge only.
- `voices --engine gemini` prints the 30 Gemini voices; `--engine edge` prints
  the Edge voices.
- The CLI reads `.env` from the current folder if it exists.

## Environment variables

| Variable | Default | Use |
| --- | --- | --- |
| `GEMINI_API_KEY` | (empty) | Free Gemini API key from https://aistudio.google.com/apikey. When set, `engine: auto` uses Gemini TTS. Put it in `.env` (git-ignored) |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Gemini TTS model (`gemini-3.8-flash-lite-tts` is faster) |
| `GEMINI_API_URL` | `https://generativelanguage.googleapis.com/v1beta/interactions` | Gemini TTS endpoint override (advanced) |
| `HOST` | `127.0.0.1` | Bind address |
| `PORT` | `5173` | Port |
| `REA_STT_MODEL` | `Xenova/whisper-small` | Whisper model id (`Xenova/whisper-base` is faster but romanizes Hindi) |
| `REA_STT_DETECT_MODEL` | `Xenova/whisper-tiny` | Fast model used only to detect the spoken language |
| `REA_STT_HINDI_MODEL` | `onnx-community/whisper-hindi-small-ONNX` | Hindi fine-tuned Whisper model used when the language is `hi` |
