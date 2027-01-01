# Changelog

## Redesign, 1 January 2027

- New visual system for both themes: colours, type (Geist and Bricolage Grotesque), and a tone per tool.
- Command menu (Ctrl or Cmd+K), collapsible sidebar, breadcrumbs and an account menu.
- New dashboard, landing and sign-in pages; lists preview what they hold.
- Documents show the file and the assistant side by side; phones switch between a tool's settings and result.
- No API or database changes.

## Released 1 January 2027

### Added
- Documents on architecture, the API, the database, security, testing and deployment.
- A daily allowance of 20 pictures per account, shared by image generation, background removal and workflow image steps.
- AI service layer (`server/services/ai/`).
- Daily limits on AI text requests, per account and for the whole app.
- Fallback between two Groq models; titles, prompt improving and section rewrites use the smaller one.
- Identical AI requests can no longer run at the same time.
- Migration `006_ai_requests.sql` (one new table).
- Workflow Studio: build, run, edit, duplicate and delete multi-step workflows, with run history and Markdown export.
- Social Studio: post variations and hashtags, autosaved drafts, campaigns, search and filters, calendar, CSV and Markdown export. Migration `009_social_drafts.sql` (one new table).
- Documents: PDF, DOCX and TXT upload, summary, key points, action items, questions with references, comparison, search and Markdown export. Migration `010_documents.sql` (three new tables). New dependency: `mammoth`.
- Questions on long documents match by meaning as well as words. Migration `011_document_embeddings.sql` (`pgvector` and one column).
- Presentations: slides from a topic or document, editing, themes, layouts, images from the library, PowerPoint and PDF export. Migration `012_presentations.sql` (one new table). New dependency: `pptxgenjs`. The Content Security Policy now lets the app read images from Cloudinary.
- Brand Studio: brand words from a brief, palettes and contrast checks, CSS variables, logo marks, ZIP kit and printable guide. Migration `013_brand_kits.sql` (one new table). `jszip` is now a direct dependency.
- Workspace: named projects, an "All work" view across every tool and recent activity on the dashboard. Migration `014_folders.sql` (two tables and one view).
- Grouped sidebar in place of the icon rail.
- Content Security Policy on the frontend.
- Colour chips for the newer tools, and links to them on the dashboard, landing page and footer.
- Enter confirms in dialogs, and Social Studio shows an example before the first result.
- Migrations `007_reset_token_index.sql` (one index) and `008_workflows.sql` (three new tables).

### Fixed
- A crafted DOCX that understates its size is refused before it can exhaust the server's memory.
- Text the database cannot store is refused as a bad request instead of failing with a server error.
- Uploading the same document twice at once keeps one copy instead of failing.
- One account can no longer create unlimited workflows (100), runs (500) or drafts (200).
- Keyboard focus stays in the page after deleting something.
- Opening the menu on a phone now moves focus into it.
- The Like button's accessible name includes the number shown on it.
- An editor that loaded twice could undo what had been typed in between.
- Publishing again with an empty tag field no longer erases a post's tags.
- A replaced cover image is removed from storage when nothing else uses it.
- The footer year is current, and the accessibility findings from the audit are fixed.

### Removed
- Image and icon files that nothing used.
