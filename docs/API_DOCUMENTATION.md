# API

JSON over HTTPS. Send `Authorization: Bearer <token>` on everything except sign-up, sign-in, password reset and `GET /`.

## Replies

Success: `{ "success": true, ... }`. Failure: `{ "success": false, "message": "..." }` with a matching status.

| Status | Meaning |
|---|---|
| 400 | Input not accepted |
| 401 | Not signed in, or the session has ended |
| 404 | Not found, including other people's items |
| 409 | Already running, or a ceiling reached |
| 413 | Body over 300 KB |
| 429 | Rate limit or daily allowance |
| 502, 503 | A provider failed or isn't configured |

JSON bodies are limited to 300 KB. A `key` is any 8 to 60 letters, digits or hyphens made by the client; sending the same one again returns the first result.

## Limits

| What | Limit |
|---|---|
| AI text requests | 20 per account and 180 for the app in 24 hours |
| Images (generate, remove background, workflow step) | 20 per account in 24 hours |
| AI routes | 40 per account and 100 per network in 15 minutes |
| Sign-up | 10 per network an hour |
| Wrong passwords | 10 per network in 15 minutes |
| Password reset | 5 per network in 15 minutes |
| Comments and reports | 30 per account in 10 minutes |
| Saved items per account | 500 social drafts, 500 runs, 200 Content Studio drafts, 100 workflows, 50 presentations, 50 projects, 30 brand kits, 20 documents |

## Account

| Method and path | Body |
|---|---|
| `POST /api/auth/register` | `name`, `email`, `password` |
| `POST /api/auth/login` | `email`, `password` |
| `POST /api/auth/forgot-password` | `email` |
| `POST /api/auth/reset-password` | `token`, `password` |
| `GET /api/auth/me` | |
| `PATCH /api/auth/profile` | `name` |
| `POST /api/auth/change-password` | `currentPassword`, `password` |

## Tools

All `POST` under `/api/ai`. `audience`, `tone` and `language` are optional writing settings.

| Path | Body |
|---|---|
| `/generate-article` | `topic`; optional `title`, `length` (800, 1200, 1600), `stream`, `draft`, writing settings, `style`, `category`, `purpose` |
| `/rewrite-section` | `topic`, `section`; optional `instructions` |
| `/generate-blog-title` | `topic`; optional `count` (1 to 15), `category`, `format`, `exclude`, `draft` |
| `/generate-image` | `description`; optional `style`, `ratio` (1:1, 16:9, 9:16, 4:3), `publish`, `draft` |
| `/enhance-prompt` | `description`; optional `style` |
| `/generate-prompt` | `idea`; optional `tool`, `kind` (simple, detailed, technical) |
| `/optimize-prompt` | `prompt` |
| `/remove-image-background` | Form field `image`: JPG, PNG or WEBP up to 10 MB |
| `/resume-review` | Form field `resume`: PDF up to 5 MB; optional `jobDescription` |

With `stream: true`, the article arrives as plain text as it is written.

## Library and drafts

| Method and path | Use |
|---|---|
| `GET /api/user/stats` | Dashboard counts and recent work |
| `GET /api/user/history` | `q`, `type`, `sort`, `page` |
| `GET, PATCH, DELETE /api/user/creations/:id` | Open, rename (`title`) or delete |
| `POST /api/user/save-article` | `title`, `content`; `id` to update |
| `POST /api/user/save-post` | `title`, `article`; optional `id`, `coverUrl`, `publish` |
| `POST /api/user/set-publish` | `id`, `publish`; optional `caption`, `tags` |
| `GET, POST /api/projects` | List or save a Content Studio draft (`data`, `status`) |
| `GET, PATCH, DELETE /api/projects/:id` | Open, autosave or delete |

## Workflows

| Method and path | Use |
|---|---|
| `GET /api/workflows/step-types` | The step types |
| `GET, POST /api/workflows` | List, or create (`name`, `steps`: 1 to 8) |
| `GET, PATCH, DELETE /api/workflows/:id` | Open, edit or delete |
| `POST /api/workflows/:id/duplicate` | Copy |
| `GET, POST /api/workflows/:id/runs` | History, or start (`input`, `key`) |
| `GET, DELETE /api/workflows/runs/:id` | Open or delete a run |
| `POST /api/workflows/runs/:id/steps/:position/run` | Run or redo one step |
| `PATCH /api/workflows/runs/:id/steps/:position` | Edit a result (`output`) |

## Social

| Method and path | Use |
|---|---|
| `POST /api/social/generate` | `source`, `platform` (Instagram, LinkedIn, X); optional `count` (1 to 5), `length`, `tone`, `language` |
| `GET, POST /api/social/drafts` | List, or create (`key`, `platform`, `body`, `campaign`, `scheduledAt`) |
| `GET, PATCH, DELETE /api/social/drafts/:id` | Open, save or delete |

## Documents

| Method and path | Use |
|---|---|
| `GET /api/documents` | List; `q` searches names and text |
| `POST /api/documents` | Form field `document`: PDF, DOCX or TXT up to 5 MB, 100 pages, 120,000 characters |
| `GET, DELETE /api/documents/:id` | Open or delete |
| `POST /api/documents/:id/analyse` | Do the next part; repeat until `analysis` is returned |
| `POST /api/documents/:id/ask` | `question` |
| `POST /api/documents/:id/compare` | `otherId` |

## Presentations and brand kits

| Method and path | Use |
|---|---|
| `GET /api/presentations`, `GET /api/brands` | List |
| `POST /api/presentations` | `key`; optional `topic` or `documentId`, `slides` (4 to 12), `theme`, `tone`, `audience`, `language` |
| `POST /api/brands` | `key`; optional `brief`, `audience`, `tone`, `language` |
| `GET, PATCH, DELETE /api/presentations/:id` | Open, save (`title`, `theme`, `slides`: 1 to 30) or delete |
| `GET, PATCH, DELETE /api/brands/:id` | Open, save or delete |

## Projects (workspace)

| Method and path | Use |
|---|---|
| `GET /api/workspace/items` | `q`, `type`, `folder` (an id or `none`), `sort`, `page` |
| `PUT /api/workspace/items/folder` | `type`, `id`, `folderId` (or `null`) |
| `GET, POST /api/workspace/folders` | List or create (`key`, `name`) |
| `PATCH, DELETE /api/workspace/folders/:id` | Rename or delete; items are kept |

## Community

| Method and path | Use |
|---|---|
| `GET /api/community/posts` | `sort`, `view`, `type`, `style`, `creator`, `q`, `page` |
| `GET, PATCH /api/community/posts/:id` | Post with comments; the owner edits `caption`, `tags` |
| `POST /api/community/posts/:id/like`, `/bookmark` | Toggle |
| `POST /api/community/posts/:id/comments` | `text` |
| `POST /api/community/posts/:id/report` | `reason` |
| `DELETE /api/community/comments/:id` | The comment's author or the post's owner |

A post is hidden from others once three accounts report it. To restore one, set `creations.hidden` to `false` and delete its rows in `reports`.
