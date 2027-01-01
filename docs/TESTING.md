# Testing

```bash
cd server && npm test
cd client && npm test && npm run lint && npm run build
cd client && npm run test:e2e   # first time: npx playwright install chromium
```

No database or API keys are needed.

| Suite | Runs on | Covers |
|---|---|---|
| `server/test/*.test.js` | The real server, an in-memory Postgres (PGlite), fake AI and image services | Routes, ownership, limits, provider failures, uploads, repeated requests, migrations |
| `client/test/*.test.js` | Node | Formatting and export helpers |
| `client/e2e/*.spec.js` | Chromium, on ports 3997 and 5175 | Each tool from sign-up to delete, phone layout, theme, keyboard focus |

After a browser test fails, `npx playwright show-report` shows what happened. Sign-up is limited to 10 an hour per network, so a spec that creates accounts sets its own `X-Forwarded-For`.

After a deployment, `cd server && npm run smoke -- <api url>` makes read-only checks of a running API.

## Not covered by automated tests

- The real providers. Their replies are faked, so output quality and their current limits are not tested.
- The hosted database. Neon differs from PGlite in driver and concurrency.
- Long-document analysis with a real model, and a DOCX saved by Word.
- Visual appearance, which is checked by eye.
