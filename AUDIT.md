# Zenith AI: Phase 0 audit and roadmap

Date: 29 December 2026. No source code was changed for this audit.

**State of the code:** the live site runs commit `865c66e` (old design). The working copy also holds an uncommitted restyle and `DESIGN.md`.

## 1. Summary

The core tools exist and are connected to real providers. It is not yet production-ready. In order of urgency:

1. **Articles are cut off.** All three lengths stopped mid-sentence in testing. This affects Write Article, Content Studio and the live site.
2. **No rate limiting.** 12 wrong logins in a row on the live API were all accepted for processing. AI endpoints are open to the same abuse.
3. **Uploads are accepted before login is checked,** with no size or type limit.
4. **The database cannot be rebuilt from the code.** Nothing creates the `creations` table.
5. **Local development writes to the production database.**
6. **No tests, and vulnerable dependencies.**

## 2. Current architecture

| Layer | What is there |
|---|---|
| Frontend | React 19 (JavaScript), Vite 7, Tailwind 4, React Router 7, Axios. Hosted on Vercel |
| Backend | Node, Express 5. Hosted on Render (free tier) |
| Database | PostgreSQL on Neon, raw SQL, no ORM, no migrations |
| Auth | Email and password, bcrypt, JWT (1 day) in `localStorage` |
| AI | Groq (text), Pollinations (images), ClipDrop (background removal) |
| Files | Cloudinary for results; Multer writes uploads to a temp folder |
| Email | Brevo (password reset) |

**Keep this stack.** The brief suggests MongoDB "only if compatible". Postgres already works and holds your data.

**Frontend routes:** `/`, `/login`, `/ai` and under it `content-studio`, `write-article`, `blog-titles`, `generate-images`, `remove-background`, `review-resume`, `community`. There is no 404 page.

**API:** `/api/auth` (register, login, forgot-password, reset-password, me), `/api/ai` (generate-article, generate-blog-title, generate-image, remove-image-background, resume-review), `/api/user` (get-user-creations, get-published-creations, toggle-like-creation, save-post).

**Database:**

| Table | Columns | Created by code |
|---|---|---|
| `users` | id, name, email, password, created_at | Yes, checked on every auth request |
| `password_reset_tokens` | id, user_id, token_hash, expires_at, used_at, created_at | Yes |
| `creations` | id, user_id, prompt, content, type, publish, likes[], created_at, cover_url | **No** (only `cover_url` is added by code) |

**Environment variables:** server `DATABASE_URL`, `JWT_SECRET`, `GROQ_API_KEY`, `CLIPDROP_API_KEY`, three `CLOUDINARY_*`, `CLIENT_URL`, `PORT`, `BREVO_API_KEY`, `EMAIL_FROM` (optional `GROQ_MODEL`). Client `VITE_API_URL`. No `.env.example`. No `.env` file is in Git history.

## 3. Feature status

"Tested" means run during this work. "Code only" means read, not run.

| Area | Status | How checked | Missing against your brief |
|---|---|---|---|
| Register, login, logout | Works | Tested | Profile, settings, session expiry handling |
| Password reset | Works | Tested | Old sessions stay valid after a reset |
| Dashboard | Partial | Tested (restyle) | Search, filter, sort, delete, previews. Live version shows invented "+92%" |
| Content Studio | Works, **output truncated** | Tested | Audience, tone, language; autosave to server; favourites; section regenerate; reopen; export |
| Write Article | **Broken: truncated** | Tested | Editing, saving drafts, tone and language, download, word count |
| Blog Titles | Partial | Tested | One text block, no per-title actions; suggested "2024" unprompted |
| Image generator | Unreliable | Tested | Free provider allows 1 image per 45 s per network; no aspect ratio, delete or unpublish |
| Background remover | Unverified | Code only | Drag and drop, file checks, before/after |
| Resume review | Partial | Tested the AI step only | Truncated in 1 of 2 runs; job matching, history, structured report; upload path not run |
| Community | Partial | Code only | Comments, captions, tags, profiles, search, paging, delete, moderation |
| Projects, usage analytics | Missing | | |
| Landing page | Partial | Tested | "Features", "Pricing", "Watch demo", footer links, social icons and newsletter do nothing |
| Pricing and premium | **To remove** | | `Plan.jsx`, pricing links, `req.plan = "premium"`, `req.free_usage` |

## 4. Frontend issues

- A clickable `div` is used for dashboard rows, tool rows, community posts and logos, so keyboard users cannot reach them.
- An expired token leaves you "signed in" with failing requests: no 401 handling.
- No error boundary; one render error blanks the app.
- One JavaScript bundle of about 500 kB; no route-level splitting.
- Content Studio drafts live in `sessionStorage`, so closing the tab loses them.
- The post popup has no focus trap or Escape key.
- API calls and business logic sit inside page components.
- Unused mock data in `assets.js`; `requirement.txt` duplicates `package.json`.

## 5. Backend issues

- `max_tokens` is 800 / 1200 / 1600 for articles, and hidden reasoning tokens count against it. Measured: asked 500-800 words, got 464; asked 800-1200, got 771; asked 1200+, got 912. All ended with `finish_reason: length`. The result is saved as if complete.
- Prompts are built in the browser and sent as-is, so the endpoints work as a general-purpose AI proxy on your key.
- No input validation or length limits on prompts, names or emails.
- Errors are inconsistent: failed login and several failures return HTTP 200.
- Raw `error.message` is returned to clients in most handlers.
- No timeouts or retries on provider calls.
- No central error handler or structured logging.
- Likes use read-then-write, so two at once can lose one.

## 6. Security

| Severity | Finding | Evidence |
|---|---|---|
| High | No rate limiting on login, reset or AI endpoints | Live probe: 12 of 12 attempts processed |
| High | `upload.single()` runs before `auth`; no file-size or type limit | `aiRoutes.js`, `multer.js` |
| High | Vulnerable packages: server 13 (1 critical, 8 high); client includes a critical one in a dev tool | `npm audit`. Exploitability not checked |
| Medium | Any signed-in user can like any post by id, including private ones | `userController.js` |
| Medium | Community returns `SELECT *`, exposing user ids, liker ids and prompts | `userController.js` |
| Medium | Token in `localStorage`; a reset does not end existing sessions | `AuthContext.jsx`, `authController.js` |
| Medium | Background-removal results are public Cloudinary URLs | `aiController.js` |
| Low | No security headers; `X-Powered-By: Express` exposed | Live response headers |
| Note | Resume text is sent to Groq; tell users. The PDF itself is deleted after use | `aiController.js` |

Checked and fine: SQL is parameterised, passwords are hashed, reset tokens are hashed and single-use, Markdown does not render raw HTML, creations are fetched by the signed-in user's id.

## 7. Database problems

- No schema file or migrations.
- `creations` mixes five kinds of content in `prompt` and `content`; there is no title, metadata or `updated_at`.
- Likes are an array, which cannot grow into comments, bookmarks or trending.
- No pagination. No index on `user_id` or `publish` was verified.

## 8. Performance

- Render's free tier sleeps, so the first request can be very slow.
- Every auth request runs `CREATE TABLE IF NOT EXISTS`.
- Lists load every row, including full article text.

## 9. Free usage model (your rule)

All tools for every signed-in user. No plans, prices, credits or payments.

- Phase 1 removes `Plan.jsx` and pricing links; Phase 2 removes `req.plan` and `req.free_usage`.
- Protection is rate limiting only (per user and per IP).
- A `usage_events` table (user, action, time) counts generations for statistics only. A future billing system could read it without a rewrite.

## 10. Roadmap

Each phase ends with lint, build, tests, a browser check and a report. Nothing is deployed without your approval.

| Phase | Contents | Size |
|---|---|---|
| **Hotfix (recommended first)** | Fix truncation and detect it; rate limits; auth before upload with size and type checks; dependency updates | Small |
| **1. UI foundation** | Mostly done by the restyle: review and ship it. Then remove pricing, fix dead controls, collapsible sidebar, skeletons, error boundary, 404, keyboard access, code splitting | Small to medium |
| **2. Backend and auth** | Separate development database; schema and migrations; validation; one error format; server-side prompts; 401 handling; profile; test setup | Medium |
| **3. Core tools** | One shared article service and editor for Studio and Write Article; title cards; image options; upload and before/after; structured resume report with job matching | Large |
| **4. Dashboard and projects** | `projects` table, history, search, filter, delete, autosave, export (Markdown, and PDF through the browser's print) | Large |
| **5. Community** | `community_posts`, `likes`, `comments`, `bookmarks`; publish with confirmation; delete own; reporting and moderation | Large |
| **6. Usage analytics** | `usage_events` and dashboard counts. No billing | Small |
| **7. Testing and deployment** | End-to-end tests, security and mobile review, `.env.example`, API and setup docs, smoke tests | Medium |

Tests are added in each phase, not left to phase 7. Zenith Flow is Content Studio extended, not a second feature.

**Phase 2 status (done, not committed or deployed):** migrations, validation, one error format, server-side prompts, session expiry handling, settings page, `.env.example` files and API tests are in place. By your choice there is no separate development database: local runs use the existing one, and both migrations are applied to it. Sign-in tokens stay in `localStorage`, because the client (vercel.app) and API (onrender.com) are on different sites, where browsers block cookies. Client and server must be deployed together.

**Phase 3 status (done, not committed or deployed):** the six tools are upgraded and were run in the browser. Fixed on the way: some valid PDF resumes were rejected as damaged. Left for later phases: saving to projects and PDF export (4), community captions (5). Known limits: images and cut-outs are stored at unguessable but public Cloudinary links; tool drafts are kept in the browser, not the database.

**Phase 4 status (done, not committed or deployed):** dashboard with real counts, a Projects page (Content Studio projects and a searchable library), a page per item, autosave to a new `projects` table (migration 003, applied), and PDF export through the print dialog. Write Article was removed at the owner's request; `/ai/write-article` redirects to Content Studio.

**Phase 5 status (done, not committed or deployed):** feed with Latest, Trending, Most liked, search, filters and paging; captions, tags, comments, saves, share links, creator pages and reporting (migration 004, applied). Posts and likes stay on `creations` instead of new `community_posts` and `likes` tables, so existing data needed no copying. No profile pictures (accounts have none) and no admin screen: moderation is owner removal plus auto-hide after three reports.

**Phase 6 status (done, not committed or deployed):** successful generations are recorded in `usage_events` (migration 005, applied, filled from existing work) and shown on the dashboard. Statistics only: no billing, credits or plan limits.

**Phase 7 status (done locally):** security and mobile review, API and client tests, CI workflow, smoke script, security headers and docs. The live smoke test waits for a deploy.

### Final feature list

Done: registration, sign-in, password reset and change; profile name; Content Studio with autosave; blog titles; images with styles, ratios and publishing; background removal; resume report with job matching; Projects with search, filter, sort, edit, delete, Markdown and PDF export; dashboard and usage statistics; community with captions, tags, likes, saves, comments, sharing, creator pages and reporting.

Not done: profile pictures, admin moderation screen, account deletion, comparing past resume reviews, regenerating several image variations at once, notifications.

Browser end-to-end tests were added afterwards with Playwright (`client/e2e`).

Not applicable: billing, plans and credits (excluded by the free usage rule). Write Article was merged into Content Studio.

## 11. Decisions needed

1. **Hotfix before Phase 1?** Recommended: your live users get cut-off articles today.
2. **Restyle:** ship it, change it, or drop it?
3. **Development database:** may I use a separate Neon branch? You would create it and give me its connection string through `.env`.
4. **Image provider:** stay on free Pollinations (limited), or add a key or another provider? Aspect ratio and variations depend on it.
5. **Resume files:** recommended: keep not storing them, and save only the analysis.
6. **New dev dependencies:** Vitest and Playwright for tests.

## 12. Not verified

Background removal end to end, resume PDF upload and parsing, likes and publishing against live data, load behaviour, and cross-user isolation with two real accounts.
