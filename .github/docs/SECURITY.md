# Security Policy

## Supported versions

Only the latest commit on `main` is supported with security fixes.

## Reporting a vulnerability

Please report security issues privately:

1. Open a draft GitHub security advisory for `iamrohitv/Elevenlabs_rea`
   (Security → Report a vulnerability), or
2. Contact the maintainer through GitHub (@iamrohitv).

Do not open a public issue for a vulnerability. Include:

- A short description of the problem and its impact.
- Steps to reproduce, or a proof-of-concept file.
- Affected commit or version and your environment (OS, Node version).

You can expect an initial reply within 7 days. A fix will be released as soon
as practical and credited unless you ask to stay anonymous.

## Scope

In scope:

- The local Node server (`src/server.mjs`) and its API routes.
- Static files in `public/`.
- CLI input handling (`src/cli.mjs`).
- Dependency vulnerabilities that affect the running app.

Out of scope:

- The REA checkout in `rea/` — see the upstream project for its policy.
- The Microsoft Edge Read Aloud service and the Whisper model provider.
- The server bound to a public interface by the user without added protection.
  By default it binds to `127.0.0.1` and has **no authentication**. Do not expose
  it directly to the internet.

## Security notes

- No API keys or credentials are required or stored by this project.
- Uploaded audio is saved to the OS temp folder and deleted after transcription.
- Request limits: 64 KB JSON, 5,000 characters for TTS text, 100 MB audio upload.
- Keep Node.js on a supported release (22+).
