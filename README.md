# Zenith AI

A full-stack AI workspace for writing, images, documents, slides, brand kits and multi-step workflows. One account, with everything you make kept together. All tools are free, within daily allowances.

**Live app:** https://zenith-ai-seven.vercel.app
**API:** https://zenith-ai-i6hc.onrender.com (free hosting, so the first request after a quiet spell can take a minute)

![Dashboard](docs/screenshots/dashboard.png)

The screenshots show sample content, not real model output.

| | |
|---|---|
| ![Workflow run](docs/screenshots/workflow.png) | ![Brand Studio](docs/screenshots/brand-studio.png) |
| ![Presentation editor](docs/screenshots/presentations.png) | ![All work, grouped into projects](docs/screenshots/projects.png) |
| ![Landing page](docs/screenshots/landing.png) | ![Dashboard in the dark theme](docs/screenshots/dashboard-dark.png) |

## The workspace

- A dashboard with one box to start an article, titles, an image, a social post or a prompt, and previews of your recent work.
- A command menu (Ctrl+K or Cmd+K) to open any page, switch theme or find your work by title.
- A sidebar that folds down to icons, and breadcrumbs for where you are.
- On phones, tools with settings and results show one view at a time.

The design rules are in [DESIGN.md](DESIGN.md).

## What it does

| Tool | What you get |
|---|---|
| Content Studio | Topic to titles, a streamed article, section rewrites and a cover. Markdown or PDF export |
| Blog Titles | 1 to 15 title ideas for a topic |
| Prompt Lab | A structured prompt from a plain idea, or a shorter version of one you have |
| Social Studio | Instagram, LinkedIn and X posts, autosaved drafts, campaigns, a calendar, CSV and Markdown export. Nothing is published to any network |
| Generate Images | Nine styles, four aspect ratios, help improving the description |
| Presentations | Slides from a topic, a document or blank. Edit, reorder, add your images, export to PowerPoint or PDF |
| Brand Studio | Name and tagline ideas, palettes with contrast checks, logo marks, a ZIP kit and a printable guide |
| Remove Background | A transparent PNG from a photo |
| Documents | Summary, key points and action items from a PDF, DOCX or TXT, answers with page or section references, and comparisons |
| Review Resume | An estimated score, stronger bullet points and an optional job-description match |
| Workflows | Chain article, titles, captions, image and export steps, run them on any topic, edit or redo each result |
| Projects | Everything from every tool, searchable and grouped into named projects |
| Community | Publish images and posts; like, save, comment and report |

Light, dark and system themes, and layouts for desktop and phone.

## How it is built

```
React (Vite, Vercel)  →  Express API (Render)  →  Neon Postgres
                                   ├─ Groq          all text generation
                                   ├─ Cloudflare    embeddings for long documents (optional)
                                   ├─ Pollinations  images
                                   ├─ ClipDrop      background removal
                                   ├─ Cloudinary    image storage
                                   └─ Brevo         password reset email
```

- **Front end:** React 19, Vite, Tailwind CSS 4, React Router
- **Back end:** Node 22, Express 5, Postgres 17 with `pgvector`, Zod, JWT, Multer

Things worth a look:

- **One AI layer** (`server/services/ai/`): daily allowances, fallback between two models, rejection of cut-off replies and of the same request running twice.
- **Document questions** combine Postgres full-text search with embeddings, and references come from stored passages so the model can't invent them.
- **Safety:** every item query is limited to its owner, uploads are checked by content and size, and prompts and provider keys stay on the server.
- **Tests** run the real server against an in-memory Postgres with faked providers, plus browser tests for each tool.

## Limits

- 20 AI text requests and 20 images per account, and 180 text requests for the whole app, in any 24 hours.
- Images are stored at hard-to-guess but public links, and email addresses are not verified.
- A workflow moves on to its next step only while its page is open.
- The free image service is slow, sometimes busy, and adds a watermark.

The full list is in [Security](docs/SECURITY.md).

## Run it locally

Needs Node 22, a Postgres database with `pgvector` (a Neon branch works) and keys for Groq and Cloudinary. The other services are optional.

```bash
git clone https://github.com/riddhi191203/Zenith-AI.git
cd Zenith-AI

cd server
npm install
cp .env.example .env     # fill it in
npm run migrate
npm run dev              # http://localhost:3000
```

In a second terminal:

```bash
cd client
npm install
cp .env.example .env
npm run dev              # http://localhost:5173
```

Use a separate database for development, never the live one.

## Tests

```bash
cd server && npm test
cd client && npm test && npm run lint && npm run test:e2e
```

No database or API keys are needed. The first browser run needs `npx playwright install chromium`.

## Documentation

| Document | What is in it |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit, and why |
| [API](docs/API_DOCUMENTATION.md) | Every route, its body and the limits |
| [Database](docs/DATABASE.md) | Tables and migrations |
| [AI integrations](docs/AI_INTEGRATIONS.md) | Models, allowances, document handling |
| [Security](docs/SECURITY.md) | What is in place and the known gaps |
| [Testing](docs/TESTING.md) | Suites and what they don't cover |
| [Deployment](docs/DEPLOYMENT.md) | Environment variables, release and rollback |
| [Changelog](docs/CHANGELOG.md) | What changed |

## Licence and author

[MIT](LICENSE). Built by **Riddhi Jain**.
