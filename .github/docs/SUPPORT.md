# Support

## Where to get help

1. Read [README.md](../../README.md) and [API.md](API.md).
2. Check open issues: <https://github.com/iamrohitv/Elevenlabs_rea/issues>
3. Start a new issue with the bug report or feature request template.

This is a community project maintained on a best-effort basis. No paid support
is offered.

## Before you ask

- Node.js version: run `node --version` (must be 22 or newer).
- Dependencies installed: run `npm install` in the project root.
- The app is started with `npm start` and opened at `http://127.0.0.1:5173`.

## Common problems

### TTS fails with a network error

TTS uses the free Microsoft Edge Read Aloud service, so it needs internet
access. Check your connection, firewall and proxy settings. If it still fails,
the upstream service may be rate-limiting the request; wait and try again.

### STT fails or hangs on the first run

The first run downloads the free Whisper model (about 40 MB) from Hugging Face
into `node_modules/@huggingface/transformers/.cache`. This needs internet once.
Later runs work offline.

### STT text is in the wrong language

Whisper defaults to English. Choose the spoken language in the UI, or pass
`--language <code>` on the CLI (for example `--language hi`).

### Voice list is empty or fails to load

The voice list comes from the same online Edge service. Check the internet
connection and reload the page.

### "sqrt" / native module errors during `npm install`

Use a clean install: delete `node_modules` and `package-lock.json`, then run
`npm install` with a stable connection.
