# Zenith AI: product roadmap

Date: 1 January 2027. Status: **in progress**; each phase below says where it stands. Current state is in [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

## 1. Goal

One workspace to create content, understand documents, build presentations, develop brand identities and automate repeat work. Free to use, no billing, extended from the existing app.

## 2. Design rules that follow from the audit

1. **Quota is the scarcest resource.** Every feature states how many AI calls it costs, and reuses saved results instead of generating again.
2. **Do in code what code can do:** palettes, SVG, exports, parsing, search and slide layout use no AI.
3. **Additive only.** New tables, new nullable columns, new routes. Existing contracts do not change.
4. **Private data stays with providers that do not train on it.**
5. **No new paid service and no Redis.**

## 3. Target architecture

```
client/src
  features/<workflows|social|documents|presentations|brand>/   new pages and their parts
server
  routes → controllers (HTTP only) → services (rules and SQL)
  services/ai/
    aiService        one entry point: run(task, input, { userId })
    registry         task → provider, model, token budget
    providers/       groq (first); cloudflare for embeddings
    usage            daily budgets, per account and app-wide, stored in Postgres
    prompts/         moved from services/prompts.js and resume.js
```

Workflows, social, slides and brand all call `aiService`, so limits apply once.

### AI providers

| Provider | Role | Why |
|---|---|---|
| Groq `gpt-oss-120b` | Long and structured output | In use; no retention by default |
| Groq `gpt-oss-20b` | Titles, captions, hashtags, short rewrites | Separate daily allowance, same provider |
| Cloudflare Workers AI (optional) | Embeddings (`bge-m3`) from Phase 4 | 10,000 free neurons a day ([pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)); no training or retention ([data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/)) |
| Google Gemini | **Not recommended** | On the free tier Google uses your content and human reviewers may read it ([terms](https://ai.google.dev/gemini-api/terms)). Unsuitable for documents and resumes |

Fallback goes only from one Groq model to the other. Nothing moves to a second company without the person agreeing.

### Long-running work without a queue

A workflow run is a set of rows in Postgres. The client asks the server to run the next step; each request does one step and returns. This survives Render sleeping or restarting, shows real progress, handles rate limits by reporting "try again in N seconds", and needs no new infrastructure. The limit: a run advances only while its page is open, and resumes when reopened. Say so in the interface.

## 4. Navigation

The current rail cannot hold the new destinations, so grouping happens when the first new page arrives (Phase 2), not at Phase 8. A wider sidebar with headings replaces the rail; the phone drawer already suits this.

| Group | Items |
|---|---|
| Home | Dashboard |
| Create | Content Studio, Blog Titles, Prompt Lab, Social Studio, Presentations |
| Visualize | Image Generator, Background Remover, Brand Studio |
| Intelligence | Documents, Resume Analysis |
| Automate | Workflows |
| Workspace | Projects, Community, Settings |

Blog Titles and Prompt Lab are added to the brief's list so that nothing existing is dropped. "Saved Workflows" is a tab inside Workflows, and usage analytics stays on the Dashboard until it needs its own page. A group appears only when it has a working page.

## 5. Data model (all new and additive)

| Phase | Tables |
|---|---|
| 1 | `ai_requests` (account, task, model, tokens, status, idempotency key, time) |
| 2 | `workflows` (owner, name, steps as JSONB), `workflow_runs` (unique idempotency key), `workflow_run_steps` (input, status, output, error, times) |
| 3 | `social_drafts` |
| 4 | `documents`, `document_chunks` (page, text, search vector, embedding) |
| 5 | `presentations` (slides as JSONB) |
| 6 | `brand_kits` |
| 7 | `folders`, plus a nullable `folder_id` on item tables |

Every table carries `user_id` with `ON DELETE CASCADE`.

**Naming:** the `projects` table already means a Content Studio draft. Renaming it would break the API and stored data. So folders get a new table, and the interface calls folders "Projects" and the existing items "Drafts".

## 6. Phases

Size: S, M, L, XL, relative to each other. Each phase starts with a short design note for approval and ends with tests, lint, build, a browser check, updated docs and a report.

### Phase 1: AI layer and quota protection (M)

**Status:** approved. The AI layer, limits, fallback, duplicate blocking and tag fix are built on branch `phase-1-ai-layer`, not yet deployed. Duplicates are blocked by a hash of the input, so no client change was needed. Prompts were left in place. The remaining audit items (orphaned covers, unused assets, footer year, accessibility findings, README drift, CSP and the index migration) were finished with Phase 2.

- `services/ai/` with the current tasks moved into it; behaviour and endpoints unchanged.
- Daily budgets per account and app-wide, stored in `ai_requests`; a clear "today's free limit is used up" message.
- Route light tasks to `gpt-oss-20b`; fall back between the two Groq models.
- Idempotency key to stop duplicate generations.
- Fix the audit's quick items: tag loss, orphaned covers, unused assets, footer year, accessibility findings, README drift.
- CSP on the frontend; a migration that records the drifted indexes.

**Risk:** moving prompts can change output quality. Mitigate by moving them unchanged and comparing samples.

### Phase 2: Workflow Studio (XL), the flagship

**Status:** built and tested locally on the same branch, not deployed. Migrations 007 and 008 are applied to the hosted database. One run with the real models (without an image step) worked.

- Sequential steps: topic → article → titles → captions → image → export.
- Step types declare what they take and produce, so invalid chains are rejected before running.
- Run all or one step, retry a failed step, edit an output, save, duplicate, delete, history, Markdown export.
- Step cards, no node canvas, no branching in this version.

**Depends on:** Phase 1. **Risks:** one run costs about 3 text calls, so at most about 50 runs a day for everyone (two of the three calls go to `gpt-oss-20b`), fewer with other use; 8,000 tokens a minute means steps may have to wait.

### Phase 3: Social Studio (L)

**Status:** built and tested locally, not deployed. Migration 009 is not applied to the hosted database. Drafts are grouped by a campaign name; linking them to projects is left to Phase 7.

Captions and posts per platform, hashtags, variations, tone, short and long, article to posts, drafts with autosave, search, calendar with time zones, CSV and Markdown export. No publishing to social networks and no engagement figures. Ask for several variations in one call. Adds caption steps to workflows if Phase 2 shipped a simpler one.

### Phase 4: Document Intelligence (XL)

Delivered in two parts.

**4a status:** built and tested locally, not deployed. Migration 010 is applied to the hosted database. 4b (meaning search) is built and tested locally; migration 011 is applied.

**Phase 5 status:** built and tested locally, not deployed. Migration 012 is applied to the hosted database. PDF text is read with the existing `pdf-parse` rather than `unpdf`.

- **4a:** upload PDF, DOCX, TXT; extract text (`unpdf` and `mammoth`); summary, key points, action items, compare; questions answered from Postgres full-text search with page or section references.
- **4b:** add `pgvector` and Cloudflare embeddings, combined with full-text search.

Original files are not stored, only extracted text. Deleting a document removes its text and embeddings. Document text is treated as data, never as instructions, and answers say when the document does not cover a question. The person is told which providers receive the text.

**Risks:** long documents exceed 8,000 tokens a minute, so summaries need section-by-section processing with limits on pages; scanned PDFs have no text; 1 GB database cap.

### Phase 5: Presentation Studio (L)

From a topic or a document: outline, editable slides, themes and layouts, reorder, delete, preview, PPTX with `PptxGenJS`, PDF through the print dialog as today. One call for the whole deck. Tests open the exported file and check its structure; also open it once in PowerPoint by hand.

**Depends on:** Phase 1; Phase 4 for decks from documents.

### Phase 6: Brand Studio (M)

**Status:** built and tested locally, not deployed. Migration 013 is applied to the hosted database.

Names, taglines, description, audience and personality from one structured call. Palettes, contrast checks, CSS variables and SVG logo marks generated in code. Brand kit export as a ZIP and a printable guide. No paid image service. Name suggestions are not trademark checks, and the screen says so.

### Phase 7: Projects and workspace (M)

**Status:** built and tested locally, not deployed. Migration 014 is applied to the hosted database.

Folders for all item types, search and filter across the workspace, sort, recent activity from real data, ownership checks, no duplicates on retry.

### Phase 8: Design system pass (M)

**Status:** done and tested locally, not deployed. No database change.

Consistency across the new pages, focus handling, dialogs, skeletons, both themes, `DESIGN.md` and `PRODUCT.md` updated. Most of the foundation already exists.

### Phase 9: Security and quality (M)

Cross-account tests for every new resource, quota and provider-outage tests, large-upload and double-submit tests, a manual end-to-end pass with test accounts on a separate database. Tests are written in each phase; this is the review.

**Status:** reviewed and fixed locally, not deployed. No database change. Open: the manual pass against a separate database has not been done.

### Phase 10: Deployment and documentation (S)

The documents listed in the brief, describing only what exists. Production rollout with your approval and a rollback plan.

**Status:** documents and the release plan (`DEPLOYMENT.md`) are written. Not deployed.

## 7. Order and dependencies

```
1 AI layer ─┬─ 2 Workflows ─ 3 Social
            ├─ 4 Documents ─ 5 Presentations
            └─ 6 Brand
                       7 Folders → 8 Design → 9 Quality → 10 Release
```

Phases run in the brief's order. Phase 3 adds social steps to the workflow engine, so Phase 2 starts with a plain caption step that Phase 3 replaces.

Because folders arrive in Phase 7, Phase 3's "organise drafts into projects" waits until then. If you want it earlier, move the `folders` table into Phase 3.

## 8. Working safely

- One branch and pull request per phase. Nothing merges without your approval, because merging to `main` deploys.
- A separate Neon branch as the development database, before Phase 1's first migration.
- Migrations only add. To roll back, redeploy the previous commit.

## 9. Main risks

| Risk | Effect | Response |
|---|---|---|
| About 100 requests a day per Groq model | Features stop for everyone mid-day | Budgets, two models, reuse of results, clear messages |
| Free terms change (they have changed recently) | Less capacity or a removed service | Provider and model set by environment variable |
| Keyless image service or ClipDrop credits end | Image tools fail | Fail clearly; choose a replacement when needed |
| Ten phases is a large scope | Many half-finished screens | Ship each phase complete; hide what is not ready. Phases 2 and 4 carry the most interview value |
| Reviewer hits a sleeping server or used-up quota | Poor first impression | Loading message for cold start; keep a share of the daily budget for each account |

## 10. Decisions needed before Phase 1

1. **Development database:** will you create a Neon branch and put its connection string in `server/.env`? Recommended.
2. **Embeddings:** will you create a free Cloudflare account for Phase 4b? It can wait until then.
3. **Daily limit per person:** proposed 20 text requests a day, so one visitor cannot use it all.
4. **Navigation:** agree to replace the icon rail with a grouped sidebar in Phase 2?
5. **Scope:** all phases in order, or stop after 5 and treat Brand Studio as optional? Recommended: decide after Phase 4.
