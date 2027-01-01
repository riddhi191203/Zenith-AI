# Zenith AI: project audit (Phase 0)

Date: 1 January 2027. Commit audited: `a090dbf` (`main`). No source code was changed.

This replaces the 29 December audit in `../AUDIT.md`. Most of that audit's findings are now fixed; section 14 reconciles them.

The proposed plan is in [PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md).

## 1. Summary

The existing app is in good shape. The six tools, accounts, projects and community are implemented, tests pass, and the interface holds up on phone, tablet and desktop. It should be extended, not rebuilt.

The main constraint on the new features is the free AI quota, not the code:

1. **The whole app gets about 100 text requests a day per Groq model**, shared by all users. One account is allowed 40 every 15 minutes, so a single person can use up the day.
2. **8,000 tokens a minute**, also shared. One long article (budget 6,000 plus the prompt) takes most of a minute's allowance.
3. **Sign-up needs no email check** (10 new accounts an hour per network), so per-account limits are easy to get around.
4. **Pushing to `main` deploys to production**, and the API applies database migrations to the live database when it starts.
5. **Local development uses the hosted database.** The earlier audit records that it is the production one.

## 2. How this was checked

| Check | Result |
|---|---|
| Source read | Server, client, migrations, tests, config and docs |
| API tests (`server`, in-memory Postgres, fake AI) | 22 of 22 pass |
| Client unit tests | 5 of 5 pass |
| Browser tests (Playwright, fake AI and images) | 9 of 9 pass |
| Lint and production build | Pass |
| Screen walk: 14 routes at 1440, 768 and 360px, with axe-core | No console errors, failed requests or horizontal overflow; 4 minor accessibility findings |
| `npm audit` | Server 0; client 2 moderate (build-time only) |
| Hosted database | Schema, indexes, extensions and row counts read; no user content read, nothing written |
| Live API smoke test | 8 of 8 pass |
| Live frontend | Loads; its stylesheet file matches a build of the audited commit |
| Providers | Groq: models and rate-limit headers from the project's key, three tiny requests. Pollinations: one 256px image |

**Not checked:** real ClipDrop call (each one spends a credit), real Cloudinary upload and delete, password-reset email delivery, signed-in use of the live site, load behaviour, quality of real AI output, and which database Render is configured with.

## 3. Architecture

```
React 19 + Vite + Tailwind 4 (Vercel)
        │  JSON over HTTPS, Bearer JWT; article text is streamed
        ▼
Express 5, Node 22 (Render free)
   routes → controllers (SQL and provider calls) → services (prompts, resume, images, usage)
        ├── Neon Postgres 17     (raw SQL, numbered migrations)
        ├── Groq                 openai/gpt-oss-120b, through the OpenAI SDK
        ├── Pollinations         images (no key)
        ├── ClipDrop             background removal
        ├── Cloudinary           image storage
        └── Brevo                password-reset email
```

About 9,800 lines of tracked source and docs (without lock files).

**Frontend.** Routes are lazy-loaded. State is React context for the session, `useStoredState` (localStorage, per account) for tool drafts, and local state elsewhere. One Axios instance, plus `fetch` for streaming. Shared UI parts are in `components/`, with rules in `DESIGN.md`.

**Backend.** Zod validation in one file, one error handler with a consistent `{ success, message }` shape and real status codes, Helmet, a CORS allow-list, and in-memory rate limits.

## 4. Feature status

"Tested" means the automated browser or API tests exercise it, with AI and image services faked.

| Feature | Status | Gaps |
|---|---|---|
| Register, sign in, sign out, change password | Works, tested | No email verification, account deletion or avatars |
| Password reset | Works, tested (API) | Email delivery not checked |
| Dashboard with usage counts | Works, tested | No separate analytics page |
| Content Studio | Works, tested | Drafts autosave; two open tabs overwrite each other |
| Blog titles | Works, tested | Favourites are kept only in the browser |
| Image generator | Works, tested; one real image fetched | Free provider is watermarked and can be busy |
| Background remover | Works with a faked provider | Real ClipDrop call and remaining credits unknown |
| Resume review | Works, tested | Length limit of 15,000 characters with the job description |
| Prompt Lab (create, shorten) | Works, tested | |
| Projects: drafts and history, search, filter, sort, rename, delete, Markdown and PDF export | Works, tested | "Projects" are Content Studio drafts, not folders |
| Community: publish, like, save, comment, report, creator pages | Works, tested | Signed-in users only, so a shared link asks for sign-in; no moderation screen |
| Light, dark and system themes | Works, tested | |

## 5. Frontend findings

| Severity | Finding | Where |
|---|---|---|
| Low | `ContentStudio.jsx` is 500 lines and mixes saving, generation and layout | `pages/ContentStudio.jsx` |
| Low | Data loading, error and busy handling is repeated in most pages | `pages/` |
| Low | `navGroups` defines groups, but the sidebar draws one flat list of 9 items. The rail has no room for the new studios | `Sidebar.jsx`, `utils/navigation.js` |
| Low | Tool drafts, including prompts, stay in localStorage after sign-out | `utils/useStoredState.js` |
| Low | Unused files: three `ai_gen_img_*`, `profile_img_1`, `user_group`, `sample_room`, three icon SVGs, `react.svg`, `vite.svg`, and `gradientBackground.png` twice (900 KB each; the `public/` copy is deployed) | `src/assets`, `public` |
| Low | Accessibility: two navigation landmarks with the same name on the landing page; a skipped heading level on Generate Images; the signed-out 404 page has no `main` landmark | axe-core |
| Low | Footer year is fixed at 2026 | `Footer.jsx` |
| Note | Example screens on empty states draw button-like items that do nothing. They are marked as examples and hidden from assistive technology | `Screens.jsx` |

No TypeScript. That is consistent today; a rewrite is not justified.

## 6. Backend findings

| Severity | Finding | Where |
|---|---|---|
| High | The AI client, model name and retry rules live inside one controller, with no per-day budget, model choice or provider interface | `aiController.js` |
| Medium | **Republishing erases tags.** Reproduced: publish with tags, unpublish, publish again with the tag field empty, and the tags are gone. The caption is kept, so the two behave differently | `PublishDialog.jsx` sends `[]`; `userController.js` `COALESCE` keeps only on `null` |
| Medium | No idempotency on generation or on creating a post or article. The buttons are disabled while busy, but a retry after a timeout makes a duplicate and spends quota twice | `aiController.js`, `userController.js` |
| Medium | Cover images made for a draft and then replaced or abandoned stay in Cloudinary | `generateImage` with `draft: true`; cleanup runs only on delete |
| Low | Creating a project is "update, then insert" with no unique constraint, so two simultaneous requests can create two | `projectController.js` |
| Low | A streamed article keeps generating after the reader leaves | `generateArticle` |
| Low | Project list stops at 100 and comments at 200, with no paging | `projectController.js`, `communityController.js` |
| Low | Logging is `console.error` only: no request id, timing or provider usage. `/` does not check the database | `server.js` |
| Low | Controllers hold SQL and business rules together; harder to reuse from a workflow runner | `controllers/` |

## 7. Database findings

Neon Postgres 17, 8 MB used. Tables: `users` (2 rows), `creations` (64), `projects` (1), `comments` (1), `usage_events` (62), `bookmarks`, `reports`, `password_reset_tokens` (0). All five migrations are applied. `vector` 0.8.7 and `pg_trgm` are available but not installed.

| Severity | Finding |
|---|---|
| Low | Schema drift: `idx_creations_user_id_created_at`, `idx_creations_publish_created_at` and `idx_password_reset_tokens_token_hash` exist in the hosted database but in no migration |
| Low | The first two duplicate `creations_user_recent` and overlap `creations_published` |
| Low | No `CHECK` constraints on `creations.type` or `projects.status`; `publish` and `likes` allow null |
| Low | `likes` is an array of user ids without foreign keys |
| Low | Migrations run statement by statement, without a transaction or lock, and are split on `;` (a function body would break) |
| Low | `creations` holds six kinds of content in `prompt` and `content`. Fine today; new content types should get their own tables |
| Note | Expired reset tokens are never removed |

Every query that reads or changes a person's items filters by their user id. Tests cover cross-account access for the main paths.

## 8. AI integrations

| | Groq | Pollinations | ClipDrop |
|---|---|---|---|
| Used for | Titles, articles, section rewrites, prompts, image-prompt improving, resume reports | Images | Background removal |
| Model | `openai/gpt-oss-120b` (`GROQ_MODEL`) | Default | ClipDrop's |
| Key | `GROQ_API_KEY` | None | `CLIPDROP_API_KEY` |
| Free limit | 10 requests/min, 100/day, 8,000 tokens/min, 200,000/day per model, per organisation ([docs](https://console.groq.com/docs/rate-limits); the key's headers confirm 100 and 8,000) | Per network, unpublished | Credit-based, 1 per image; balance unknown ([docs](https://clipdrop.co/apis/docs/remove-background)) |
| Timeout | 60 s | 90 s, on the Cloudinary fetch | 60 s |
| Retry | 1 (SDK default rules) | None | None |
| Fallback | None | None | None |
| Errors shown | Busy (429) or no response (502); cut-off replies are rejected and not saved | "Free image service is busy" (503) | Generic failure (502) |
| Data | Not retained by default ([docs](https://console.groq.com/docs/your-data)) | Prompt is sent in the URL | Image is sent |

Observations:

- `openai/gpt-oss-20b` has its own 100-a-day allowance (checked), so sending light tasks there roughly doubles capacity with no new provider.
- Groq offers no embedding model on this key, which matters for document search.
- The key can also use `qwen/qwen3.8-27b`.
- Pollinations' current API needs a key; the keyless address used here is its older one and could change ([docs](https://github.com/pollinations/pollinations/blob/main/APIDOCS.md)).
- ClipDrop is now part of Jasper, and its credits are finite. Check the balance in its dashboard.

## 9. Security

| Severity | Finding |
|---|---|
| High | Quota exhaustion: limits are per 15 minutes, held in memory, reset on restart, and have no daily or app-wide ceiling. Open sign-up multiplies them |
| Medium | Three new accounts can hide any post; restoring it needs SQL |
| Medium | No Content-Security-Policy on the frontend, while the token is in `localStorage` |
| Low | Registration reveals whether an email is taken |
| Low | Images and cut-outs are public Cloudinary links that are hard to guess; unpublishing does not revoke them |
| Low | `http://localhost:5173` is an allowed origin in production too |
| Low | `pdf-parse` 1.1.4 parses untrusted files with a very old PDF.js. `npm audit` reports nothing, but it is unmaintained; replace it before adding more document types |
| Note | Resume text goes to Groq; the screen says so |

Checked and sound: parameterised SQL, bcrypt, hashed single-use reset tokens, sessions ended by a password change, upload type checked by file content and size, sign-in checked before an upload is read, no raw HTML from Markdown, outside images blocked in posts, provider keys only on the server, prompts built on the server, and no `.env` file tracked.

## 10. Deployment

- `render.yaml` has `autoDeploy: true`; Vercel builds from the repository. CI runs on the same push and does not block either.
- `npm start` runs migrations first (`prestart`). A failing migration stops the API from starting.
- There is no staging environment. Neon's free plan allows branches, which could serve as a development database.
- Render builds with `npm install`, not `npm ci`.
- Render's free service sleeps after 15 minutes, has 750 hours a month and loses local files on restart ([docs](https://render.com/docs/free)). The app already keeps nothing on disk.
- Neon's free plan gives 1 GB per project and 100 compute-hours a month ([pricing](https://neon.com/pricing)).
- The live API's limits and keys were not inspected in the Render or Vercel dashboards.

## 11. Performance and mobile

- Main bundle 328 KB (110 KB compressed) and a 160 KB Markdown chunk. Pages are split. No action needed now.
- History search uses `ILIKE` over full text. Fine at this size; add `pg_trgm` or full-text indexes if it grows.
- The community "trending" order is computed for every row on every request.
- Cold starts on Render can delay the first request by about a minute, which matters for a reviewer's first visit.
- Mobile: no page overflows at 360px; the drawer traps focus and closes with Escape.

## 12. Technical debt

- Provider calls, SQL and rules are in controllers (section 6).
- `client` and `server` validation rules for passwords are duplicated by hand.
- `README.md` says the desktop sidebar is collapsible; it is a fixed rail. `requirement.txt` repeats both `package.json` files and is out of step. `DESIGN.md` and `PRODUCT.md` describe "six tools".
- Dependencies behind a major version: `pdf-parse`, `dotenv`, `vite`, `eslint`. None is urgent.
- `.impeccable/` is untracked and not ignored.

## 13. Keep as it is

- The stack, and the existing API paths and response shape.
- `utils/http.js`, `utils/validate.js`, the auth middleware and upload checks.
- Numbered, additive migrations.
- Prompts built on the server; rejecting cut-off output; the explainable resume score.
- The test harness that runs the real server on in-memory Postgres.
- Content Studio's autosave queue and draft keys.
- The design system in `DESIGN.md`, including Figtree. The brief suggests Montserrat "if consistent with the current design system"; it is not.
- Confirm dialogs, empty, loading and error states, and the print-based PDF export.

## 14. Reconciling the earlier audit

| 29 December finding | Now |
|---|---|
| Articles cut off | Fixed: larger budgets, and cut-off output is rejected |
| No rate limiting | Fixed per network and account; daily ceiling still missing |
| Uploads before sign-in, no limits | Fixed |
| Database not rebuildable | Fixed with migrations; three extra indexes remain |
| Vulnerable packages | Fixed (server 0) |
| No tests | Fixed |
| Community leaks ids and prompts; liking private posts | Largely fixed: only visible posts can be acted on, and a prompt shows only when there is no caption. Creator ids are returned on purpose |
| Token survives password reset | Fixed |
| No security headers | Fixed, except CSP on the frontend |
| Pricing and premium code | Removed |
| Local development writes to the shared database | Still true, by the owner's earlier choice |
