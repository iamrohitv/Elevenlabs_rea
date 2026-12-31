# Contributing

Thanks for helping improve ElevenLabs REA.

## Ground rules

- Keep the app free and keyless: do not add paid APIs or secrets.
- Keep `rea/` local. It is git-ignored and must not be committed.
- One task per commit. Do not mix unrelated changes.
- Use plain, simple English in docs and comments.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```
type(optional-scope): short summary
```

| Type | Use for |
| --- | --- |
| `feat` | New feature or user-visible behaviour |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `chore` | Tooling, config, ignore files, deps |
| `refactor` | Code change with no behaviour change |
| `test` | Test or verification work |

Examples:

```
feat: add web UI for speech to text
fix: handle empty TTS text with a clear error
docs: record ElevenLabs TTS analysis
```

Small commits only. If a task touches two independent areas, split it into two commits.

## Record every change

Update [CHANGES.md](CHANGES.md) with the IST time and add a line to
[logs/](logs/) for the day. Use the format already used in those files.

## Workflow

1. Branch from `main`: `git switch -c feat/short-name`.
2. Make the smallest change that solves the task.
3. Run the app (`npm start`) and test the affected flow (TTS, STT, CLI, or UI).
4. Update the docs and change log in the same or a following `docs:` commit.
5. Commit directly on `main` (this is a private repo; pull request files are not used).

## Code style

- ESM only (`import`/`export`), Node 22+.
- No new runtime dependency unless it is needed and documented in
  [ARCHITECTURE.md](ARCHITECTURE.md).
- Keep files small and focused; put shared helpers in their own module.
- Validate inputs on the server and return `{ "error": "message" }` on failure.
