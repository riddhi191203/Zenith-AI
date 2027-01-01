# Database

Postgres 17 (Neon) with the `vector` extension. The schema is the SQL in `server/migrations/`.

## Migrations

`npm run migrate` applies files that haven't run, in name order, and records them in `schema_migrations`. `npm start` does this first; `npm run dev` does not. All migrations so far only add to the schema, except that 004 and 005 also fill in values for existing rows.

| File | Adds |
|---|---|
| 001 | `users`, `password_reset_tokens`, `creations` |
| 002 | Session version, cover image, indexes |
| 003 | `projects` (Content Studio drafts) |
| 004 | Community columns, `comments`, `bookmarks`, `reports` |
| 005 | `usage_events` |
| 006 | `ai_requests` |
| 007 | Index on reset tokens |
| 008 | `workflows`, `workflow_runs`, `workflow_run_steps` |
| 009 | `social_drafts` |
| 010 | `documents`, `document_chunks`, `document_answers` |
| 011 | `vector` extension, `document_chunks.embedding` |
| 012 | `presentations` |
| 013 | `brand_kits` |
| 014 | `folders`, `folder_items`, view `work_items` |

## Tables

| Table | Holds | Notes |
|---|---|---|
| `users` | Name, email, bcrypt hash, `token_version` | Every other table's rows are removed with the account |
| `password_reset_tokens` | SHA-256 of each reset token, expiry | |
| `creations` | Library items: articles, posts, titles, images, resume reports, prompts | `publish`, `likes`, `hidden` drive the Community |
| `projects` | Content Studio work in progress (JSON) | Not the same as the Projects page's groups, which are `folders` |
| `comments`, `bookmarks`, `reports` | Community activity | Removed with the post |
| `usage_events` | One row per successful generation | Statistics only |
| `ai_requests` | One row per AI text or image request | Daily allowances. Holds no prompt or reply |
| `workflows` | Name and steps (JSON) | |
| `workflow_runs`, `workflow_run_steps` | A run's input, a copy of the steps, each result | Editing a workflow leaves past runs alone |
| `social_drafts` | Post text, platform, campaign, planned time | Nothing is published anywhere |
| `documents`, `document_chunks` | Extracted text in passages, analysis, embeddings | The file itself is not kept |
| `document_answers` | Questions and comparisons | |
| `presentations` | Slides (JSON), theme | |
| `brand_kits` | Brand words and choices (JSON) | Palettes and logos are computed, not stored |
| `folders`, `folder_items` | Named groups and what is in them | Deleting a group keeps its items |

`work_items` is a view listing everything a person has made in one shape: `user_id`, `type`, `id`, `title`, `updated_at`.

## Repeated requests

`workflow_runs`, `social_drafts`, `presentations`, `brand_kits` and `folders` have a unique `(user_id, key)`, and `documents` a unique `(user_id, hash)`, so a double press or a retry makes one row.
