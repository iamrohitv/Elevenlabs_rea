# How ElevenLabs Works — REA Analysis

Captured on 2026-12-31 between 18:35 and 18:46 IST using **REA 7.1.0**
(`morluto/rea`, local checkout `rea/`, published runtime at
`rea/.runtime/node_modules/rea-agents`) against live `elevenlabs.io` pages
in headless Chrome over CDP (`http://127.0.0.1:9222`).

> Scope: this is evidence from public web pages and the public API reference
> documentation. ElevenLabs server internals (the neural model itself) were not
> inspected and are described here only at the API level.

## Commands used

```bash
R="rea/.runtime/node_modules/rea-agents/scripts/rea.mjs"

# 1. Homepage: target list, bundle analysis, full page inspection, script export
node "$R" list-browser-targets http://127.0.0.1:9222
node "$R" analyze-web-bundle http://127.0.0.1:9222 E351AFF112695F110985E197D2F5F294 \
  --detail summary --evidence_output .cache/rea/elevenlabs-web-bundle-2.evidence.json
node "$R" inspect-web-page http://127.0.0.1:9222 E351AFF112695F110985E197D2F5F294 \
  --include-script-sources --detail complete --json
node "$R" export-web-scripts .cache/rea/el-inspect-full.json .cache/rea/el-scripts

# 2. TTS API reference page: accessibility text capture
node "$R" inspect-web-page http://127.0.0.1:9222 7176E730E3B08B21FF5DF68D0036FBE2 \
  --include-accessibility-text --observation-ms 2000 --detail complete --json
```

## Evidence

| What | Evidence ID | Local file (git-ignored) |
| --- | --- | --- |
| Homepage bundle analysis summary | `ev_ca65c2a3459f1ed5a6b38db5e80311814e5785c882616146583f9c84ca49cb55` | `.cache/rea/el2.json`, `elevenlabs-web-bundle-2.evidence.json` |
| Homepage full page inspection (scripts) | `ev_9761222769bcdfc800c4a56b5af54e102071e44d6a926bb228a8e534258ab0a3` | `.cache/rea/el-inspect-full.json` |
| Exported homepage scripts | `ev_bbe87d8f6f0dc359d831a94a147623441eb6a664ecaa379cc6607c5897f8eb9a` | `.cache/rea/el-scripts/` |
| TTS API reference page capture | `ev_7d7e04664a7255390c515e3a273a53c08229a316fab9760b6832db7aee311ad0` | `.cache/rea/el-docs-inspect.json` |

## Finding 1 — the website front end

- `elevenlabs.io` is a **Next.js** application: REA `analyze-web-bundle` reported
  50 scripts observed/analyzed, 4 high-confidence `vendor_fingerprint`
  inferences for "Next.js", and **0 static endpoint candidates**.
- REA limitations say static findings are observations; endpoints built at
  runtime stay unknown. The exported homepage scripts contain analytics and the
  Next.js shell, not the TTS request code.
- REA hotspots: the app loads its API logic dynamically; the public API contract
  is documented on the API reference page (next finding).

## Finding 2 — the TTS API contract (from REA page capture)

REA captured the page `https://elevenlabs.io/docs/api-reference/text-to-speech/convert`
and its accessibility text. Observed text includes:

**Endpoint**

```
POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128
xi-api-key: <api key>
Content-Type: application/json

{
  "text": "The first move is what sets everything in motion.",
  "model_id": "eleven_multilingual_v2"
}
```

**Path and query**

- `voice_id` (required): "ID of the voice to be used. Use the Get voices endpoint list all the available voices."
- `output_format` (optional, default `mp3_44100_128`): formatted as
  `codec_sample_rate_bitrate` (for example `mp3_22050_32`). Higher MP3 bitrates
  and PCM/WAV 44.1 kHz require paid tiers. The page lists 28 enum values.
- `enable_logging` (default `true`), `optimize_streaming_latency` (0–3, marked deprecated).

**Request body**

| Field | Type | Required | Observed behaviour |
| --- | --- | --- | --- |
| `text` | string | yes | "The text that will get converted into speech." |
| `model_id` | string | no | Defaults to `eleven_multilingual_v2`; list via `GET /v1/models`; check `can_do_text_to_speech` |
| `language_code` | string or null | no | ISO 639-1 code for the model and text normalization; ignored if unsupported by the model; "not supported for multilingual_v2 models" |
| `voice_settings` | object or null | no | Per-request overrides of the stored voice settings |
| `pronunciation_dictionary_locators` | list | no | Up to 3 locators applied in order |
| `seed` | integer or null | no | Repeatable generation seed |

A separate "Create speech with timing" endpoint is also listed on the page.

## How ElevenLabs converts text to speech

From the captured contract, the flow is:

1. **Pick a voice** — `GET /v1/voices` returns voices, each with a `voice_id`
   (and its own language/accent). The voice fixes timbre and pronunciation style.
2. **Pick a model** — `GET /v1/models` lists TTS models such as
   `eleven_multilingual_v2`; `can_do_text_to_speech` tells which support speech.
3. **Send text** — client sends `text` plus `voice_id`, optional `model_id`,
   optional `language_code`, and `output_format` to `POST /v1/text-to-speech/{voice_id}`.
4. **Server synthesis** — the service runs a neural TTS model for that voice,
   normalizes text (numbers/dates may depend on language and model) and encodes
   audio; `mp3_44100_128` is the default response format (MP3 bytes).
5. **Stream or return** — latency options and timing endpoints exist for
   streaming/lower latency; the plain endpoint returns the audio body.

In short: **different voices = different `voice_id`; different languages =
multilingual model + voice locale + optional `language_code` for normalization.
The result is an audio file (MP3 by default) returned over HTTP.**

## Finding 3 — Audio tags (ElevenLabs v3-style reference)

The public ElevenLabs audio-tag model (Eleven v3) puts square-bracket tags
inline in the text, right before the words they should change, for example
`[happy]`, `[excited]`, `[sad]`, `[angry]`, `[whisper]`, `[curious]`,
`[sarcastic]`, `[nervous]`, `[tired]`, `[crying]`, `[laughs]`, `[sighs]`,
`[pause]`. Tags can occur mid-sentence and change how the same voice speaks the
following words. They do not change the voice identity.

The REA capture above covers the public `eleven_multilingual_v2` API reference
and the website shell. It did not show a separate "Eleven v4" contract. The
audio-tag behaviour used here is the public ElevenLabs v3 audio-tag style.

Local rebuild: `src/tags.mjs` has the tag table and clause-level auto placement;
`src/tts.mjs` maps each tag to Edge Read Aloud prosody (rate, pitch, volume) and
turns pause tags into real silence with `ffmpeg-static`.

## How this project rebuilds it for free

| ElevenLabs concept | This project (free) |
| --- | --- |
| `POST /v1/text-to-speech/{voice_id}` | `POST /api/tts` in `src/server.mjs` |
| `GET /v1/voices` | `GET /api/voices` (309 Edge read-aloud voices, 142 locales) |
| `voice_id` | Edge voice name, e.g. `en-US-AriaNeural`, `hi-IN-SwaraNeural` |
| `model_id` | Engine choice: Edge Read Aloud (TTS) / local Whisper (STT) |
| `language_code` + voice locale | Voice locale for TTS; `--language` / UI language for STT |
| `output_format` (MP3) | MP3 24 kHz 96 kbps (`audio-24khz-96kbitrate-mono-mp3`) |
| `xi-api-key` | None — free services, no key |
| `voice_settings` overrides | `rate`, `pitch`, `volume` (TTS); language (STT) |
| Audio tags (Eleven v3 style) | Inline square-bracket tags in `src/tags.mjs` mapped to Edge prosody and silence |
| Speech-to-text output | Local Whisper → TXT and SRT (not part of the captured TTS endpoint) |

The rebuilt app follows the same client → API → audio logic, but uses free
engines so no ElevenLabs account or API key is needed.
