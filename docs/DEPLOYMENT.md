# Deployment

The app deploys from `main`: Render builds the API (`render.yaml`) and Vercel builds `client/`. Pushing `main` deploys both.

## Environment

**Render (`server/`)**

| Variable | Needed | Use |
|---|---|---|
| `NODE_VERSION` | Yes | `22` |
| `CLIENT_URL` | Yes | The app's address, for CORS and reset links |
| `JWT_SECRET` | Yes | A long random value; the server won't start without it |
| `DATABASE_URL` | Yes | Neon connection string |
| `GROQ_API_KEY` | Yes | Text tools |
| `CLOUDINARY_CLOUD_NAME`, `_API_KEY`, `_API_SECRET` | Yes | Image storage |
| `CLIPDROP_API_KEY` | For background removal | |
| `BREVO_API_KEY`, `EMAIL_FROM` | For password reset | |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | Optional | Long-document questions match by meaning; without them, by words |
| `AI_DAILY_LIMIT_PER_USER`, `AI_DAILY_LIMIT`, `AI_IMAGE_DAILY_LIMIT_PER_USER` | Optional | Change the allowances (20, 180, 20) |
| `GROQ_MODEL`, `GROQ_LIGHT_MODEL` | Optional | Change the models |

Build: `npm install`. Start: `npm start`, which applies new migrations first.

**Vercel (`client/`)**: `VITE_API_URL`, the API's address.

## Releasing the current work

The live app is at commit `a090dbf`. The branch `phase-1-ai-layer` holds everything since.

What changes on release: the new tools and pages, daily allowances on text and images, a Content Security Policy, one new server dependency (`mammoth`) and two client ones (`pptxgenjs`, `jszip`). The hosted database already has migrations 001 to 014, so the start-up migration should report "Already up to date". Existing routes keep their paths; AI routes can now also answer 409 or 429.

Before pushing:

1. Make a Neon backup branch of the database.
2. Add the two `CLOUDFLARE_` variables in Render, if wanted.
3. Check that `CLIENT_URL` and `VITE_API_URL` point at each other's live address.
4. Run all the tests in `TESTING.md`.

Release:

1. Merge the branch into `main` and push.
2. Wait for both builds. Vercel usually finishes first, so new pages can show errors until Render is ready.
3. Run `npm run smoke -- https://your-api.onrender.com`.
4. With a test account: sign in, generate titles, open Projects and Community, upload a small text file, make a blank presentation, then delete what you made.
5. Read the Render logs for errors.

## Rolling back

Redeploy `a090dbf` on both Render and Vercel (or revert the merge and push). Leave the database as it is: the added tables and columns don't affect the older code.

One risk after a rollback: the older code doesn't know that a presentation or workflow result can use a library image, so deleting that image from the library would also delete the stored file.
