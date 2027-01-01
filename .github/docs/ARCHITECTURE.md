# Architecture

## Overview

```
Browser (public/)
   │  fetch /api/voices, /api/tts, /api/tag, /api/stt
   ▼
Node HTTP server (src/server.mjs, 127.0.0.1:5173)
   ├── TTS: src/tts.mjs ──► src/tags.mjs (auto tags + tag parsing)
   │            ├──► src/lang.mjs (detect text language for auto voice)
   │            └──► msedge-tts ──► Microsoft Edge Read Aloud ──► MP3 bytes (parts joined)
   └── STT: src/stt.mjs ──► ffmpeg-static (decode to 16 kHz mono)
                          ├► Whisper language detection (auto) ──► language code
                          ├► other languages: Xenova/whisper-small ──► text + timestamps
                          └► Hindi: whisper-hindi-small + silence split ──► src/hindi.mjs ──► punctuation
                                                                     └► src/srt.mjs ──► TXT + SRT
```

## Components

| File | Responsibility |
| --- | --- |
| `src/server.mjs` | HTTP server, static files from `public/`, JSON API, request limits, error handling |
| `src/tts.mjs` | Lists free Edge voices (`listVoices`) and synthesizes MP3 (`synthesize`) with expression tags |
| `src/tags.mjs` | Audio tags (ElevenLabs v3 style), prosody and pause values per tag, clause-level `autoTagText()` placement and `parseSegments()` |
| `src/lang.mjs` | `detectTextLanguage()`: script ranges and common words for text language detection |
| `src/stt.mjs` | Decodes audio with ffmpeg, detects spoken language, runs local Whisper, splits Hindi audio at silence, normalizes timed segments |
| `src/hindi.mjs` | `polishHindiText()`: Devanagari spacing, ending punctuation (`।`, `?`), repeated-word cleanup |
| `src/srt.mjs` | `formatTimestamp`, `buildSrt` (sequential cues, max two lines), `buildTxt` |
| `src/cli.mjs` | `voices`, `tts`, `stt` commands for terminal use |
| `public/index.html` | Two-tab UI: Text to Speech, Speech to Text |
| `public/app.js` | Calls the API, fills voice list with gender filter, shows detected language and applied tags, plays/downloads MP3, downloads TXT/SRT |
| `public/style.css` | Dark theme, responsive layout |

## TTS flow

1. Page loads: `GET /api/voices` → list of `{name, label, gender, locale}`.
2. User types text, chooses voice (grouped by language), voice gender, speed and
   pitch. The voice list starts with **Auto detect language from text**, and the
   gender select (`Any`, `Female`, `Male`) filters the list and the auto voice.
   While auto is selected, the UI calls `POST /api/detect` as the text changes
   and shows the detected language and voice. The **Auto Add Audio Tags** button
   calls `POST /api/tag` and writes the tagged text back into the text box, so
   the user can edit it before generating.
3. `POST /api/tts` with `{text, voice, gender, rate, pitch}`; `text` may contain
   tags like `[excited]` or `[sad]`. When `voice` is `"auto"` or missing,
   `resolveVoice()` detects the text language with `detectTextLanguage()` and
   picks a matching voice (`pickVoiceForLanguage()`) with the optional gender
   filter, for example Hindi male text gives `hi-IN-MadhurNeural`. Response
   headers include `x-voice`, `x-language`, `x-voice-auto` and `x-tags` (the
   bracket tags applied to the audio). The API also accepts `autoTag: true` to
   tag the text on the server.
4. `synthesize()` parses tags into segments, adds each tag's rate/pitch/volume to
   the user values, and makes one Edge Read Aloud request per tag run. (Edge
   rejects 3 or more `<prosody>` nodes in one SSML request, so one request per
   run is used.) A pause tag adds real silence. For tagged text, each Edge MP3
   part is decoded to 24 kHz PCM, trimmed of Edge's long boundary silence, and
   joined with a short 120 ms gap; the result is encoded to one MP3. Untagged
   audio is returned as the single Edge MP3. Tag deltas are strong enough to
   hear: for example `[excited]` is faster and louder, `[whisper]` is slower and
   much quieter, and `[sad]` is slower and softer. The tag set follows ElevenLabs
   v3 audio tags (for example `[curious]`, `[sarcastic]`, `[nervous]`, `[tired]`,
   `[crying]`, `[exhales sharply]`, `[pause]`), and aliases such as `[laugh]` or
   `[surprise]` map to the supported tags. Auto-tag adds `[short pause]` before
   plain sentences, keeps plain narrative sentences untagged, and places
   narrative cues (`[thoughtful]`, `[whisper]`, `[exhales sharply]`,
   `[surprised]`) before the matching clause, including quoted speech after an
   em dash.
5. Server returns `audio/mpeg`. Browser plays it, shows the tagged text, the
   applied tags and offers **Download MP3**.

## STT flow

1. User selects an audio/video file and a spoken language (default: auto detect).
2. `POST /api/stt?language=<code>` sends the raw file body (max 100 MB).
3. Server writes a temp file, `transcribeFile()` runs ffmpeg to 16 kHz mono float samples.
   With `language=auto`, `detectLanguage()` runs the fast `whisper-tiny` detector
   on the first 30 s from `<|startoftranscript|>` and picks the highest language
   token. This is needed because Transformers.js Whisper has no built-in language
   detection and falls back to English.
4. For Hindi, the app uses the fine-tuned `onnx-community/whisper-hindi-small-ONNX`
   model. The audio is split into ranges at pauses of 0.35 s or more, and each
   range is transcribed alone. This stops the fine-tuned model from ending a
   transcript at the first long pause. `polishHindiText()` adds Devanagari
   sentence punctuation and removes repeated words. If the Hindi model cannot
   load, the app falls back to the default Whisper model.
5. For other languages, the Whisper pipeline runs with the detected language and
   `return_timestamps: true`. Chunks are normalized to `{start, end, text}` segments.
6. `buildSrt()` splits long text into cues at sentence ends or word boundaries,
   wraps each cue to at most two balanced lines of about 42 characters, keeps
   numbering sequential and timestamps as `HH:MM:SS,mmm`, and prevents overlaps.
   `buildTxt()` writes the plain text.
7. Server returns `{text, txt, srt, segments, duration, model, language, languageAuto}`. Browser shows both boxes and offers download/copy.

## Dependencies

| Package | Version | Use | Cost |
| --- | --- | --- | --- |
| `msedge-tts` | 2.1.1 | Free Edge Read Aloud voices, MP3 output | Free, no key (needs internet) |
| `@huggingface/transformers` | 4.4.0 | Local Whisper STT (ONNX) | Free, no key |
| `ffmpeg-static` | 5.3.0 | Decode any input format to PCM | Bundled binary |
| `onnxruntime-node` (transitive) | 1.31.1 | Whisper inference runtime | Free |

STT model for non-Hindi languages: `Xenova/whisper-small` (q8); override with `REA_STT_MODEL`.
Language detection uses `Xenova/whisper-tiny` (q8); override with `REA_STT_DETECT_MODEL`.
Hindi model: `onnx-community/whisper-hindi-small-ONNX` (q8); override with `REA_STT_HINDI_MODEL`.
Cache: `node_modules/@huggingface/transformers/.cache/Xenova/whisper-small` (about
250 MB), `.../Xenova/whisper-tiny` (about 75 MB) and
`.../onnx-community/whisper-hindi-small-ONNX` (about 405 MB).
Notes:
- The Hindi fine-tuned model gives accurate Devanagari Hindi (for example `मुफ्त`, `परीक्षण`, `पसंद`).
  It needs silence splitting because it tends to stop at long pauses.
- whisper-small writes Hindi in Devanagari script but makes more word errors.
- whisper-tiny and whisper-base are faster but write Hindi in Latin script (romanized).
- On 4 CPU cores, whisper-small takes about 1 minute for a short clip. Hindi takes
  about 10–13 seconds per spoken sentence because each silence range is a separate pass.
- The Hindi model ships without `lang_to_id`; `stt.mjs` adds the fixed Whisper language
  and task token ids at load time.

## Limits and safety

- Server binds to `127.0.0.1`; no authentication. Do not expose it to the internet as-is.
- TTS text limit: 5,000 characters; JSON body limit: 64 KB; audio upload limit: 100 MB.
- Temp upload files are written to the OS temp dir and deleted after transcription.
- No secrets or API keys are stored or required.
- `rea/` is a local research checkout (ignored). The app does not depend on it at runtime.

## Design choices

- **Free and keyless**: Edge Read Aloud for TTS and local Whisper for STT give multi-voice, multi-language output without paid accounts.
- **Text language detection is rule-based**: `src/lang.mjs` uses Unicode script ranges and common-word scores, so it is fast, offline, and needs no new dependency. It covers the main scripts and common Latin languages, plus Hinglish. Short ambiguous Latin text defaults to English.
- **Same story as ElevenLabs, different engine**: the request shape stays simple (text + voice + language + speed) so it feels like a minimal ElevenLabs TTS flow, but no ElevenLabs API or key is used.
- **No framework**: Node built-in `http` plus plain browser JS keeps dependencies small.
- **STT language auto-detect is done in-app**: Whisper in Transformers.js defaults to English; the app reads the Whisper language tokens itself. Users can still pick a language by hand.
- **Audio tags are best-effort**: Edge Read Aloud has no emotion style. Tags follow the ElevenLabs v3 inline style and map to larger speed, pitch and volume changes, plus real silence for pause tags. The applied tags are reported in `x-tags` and the UI; real laughs or sighs are not generated. `<break>` and `<mstts:express-as>` are rejected by the free endpoint.
- **Auto tag placement is clause-level**: `autoTagText()` splits each sentence into clauses at commas and conjunctions, then puts the tag right before the clause that holds the feeling word, after a leading conjunction or quote. This follows ElevenLabs v3-style tag placement. If no clause has a feeling word, one fallback tag goes at the sentence start.
