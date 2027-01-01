# Architecture

Zenith AI is a React single-page app and an Express API, deployed separately.

```
Browser ── React app (Vercel)
   │
   └── HTTPS + Bearer token ── Express API (Render) ── Neon Postgres
                                   ├─ Groq          all text generation
                                   ├─ Cloudflare    embeddings for long documents (optional)
                                   ├─ Pollinations  image generation
                                   ├─ ClipDrop      background removal
                                   ├─ Cloudinary    image storage
                                   └─ Brevo         password reset email
```

The browser never talks to an AI provider and holds no provider key.

## Server (`server/`)

Node 22, Express 5, ES modules, raw SQL through `@neondatabase/serverless` tagged templates.

| Folder | Job |
|---|---|
| `routes/` | Paths, and the order of sign-in, rate limits and uploads |
| `controllers/` | Request handling. Every item query is limited to the signed-in account |
| `services/` | AI layer, prompts, document reading and search, workflow steps, image cleanup |
| `middlewares/` | Sign-in and rate limits |
| `utils/` | Input schemas (Zod), errors, migrations |
| `configs/` | Database, Cloudinary, email, uploads |
| `migrations/` | Numbered SQL files, each applied once |

A request runs: Helmet and CORS → body parser → rate limit → sign-in → controller (validates with Zod) → error handler. On upload routes, sign-in and limits come before the file is read.

## Client (`client/src/`)

React 19, Vite, Tailwind 4, React Router.

| Folder | Job |
|---|---|
| `pages/` | The original tools, dashboard, projects, community, settings |
| `features/` | Brand, documents, presentations, social, workflows, workspace |
| `components/` | Shared interface parts (listed in `DESIGN.md`) |
| `utils/`, `lib/`, `context/` | Helpers, the API client, theme and sign-in state |

Each page is loaded when first opened. PowerPoint, ZIP and PDF output are made in the browser, so the server does no file conversion.

## Decisions

| Decision | Why | Cost |
|---|---|---|
| No job queue | Free hosting has no worker process | A workflow moves on only while its page is open; long documents are analysed one request at a time |
| One AI layer (`services/ai/`) | Limits and model fallback apply everywhere | Every feature has to go through it |
| Daily allowances stored in Postgres | They survive restarts | Two extra queries per request |
| Short-term rate limits held in memory | No extra service | They reset on restart and don't work across several instances |
| Exports made in the browser | No server memory or storage spent | Output depends on the browser, for PDF through its print dialog |
| Projects group items through one table and one view | The tools' own tables stay unchanged | A new item type has to be added to the view |
