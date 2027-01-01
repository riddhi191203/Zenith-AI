# Security

What is in place, and what isn't. Reviewed 1 January 2027; no outside audit or penetration test.

## Accounts and sessions

- Passwords are hashed with bcrypt. New ones need 8 to 72 characters with upper and lower case, a number and a symbol.
- Sessions are JWTs (HS256) lasting one day. The account is checked on every request, and changing or resetting a password ends other sessions.
- Reset links work once, expire after 15 minutes and are stored only as a hash. The reply is the same whether or not the account exists.

## Access and input

- Every private route requires sign-in, and item queries are limited to the owner. Another person's item is reported as not found.
- Inputs are checked with Zod. SQL is parameterised.
- Uploads are checked by content and size and deleted after processing. A DOCX is unpacked under a 50 MB ceiling first.
- Errors carry no internal detail. Request bodies are not logged.

## Browser

- The app sends a Content Security Policy, `X-Frame-Options: DENY`, `nosniff` and no referrer. The API uses Helmet and allows only the app's origin.
- Markdown is rendered without raw HTML, and only images stored on Cloudinary are shown.
- CSV export quotes cells that a spreadsheet would read as formulas.

## AI and uploaded text

- Provider keys stay on the server, and prompts are built there.
- Uploaded documents are sent as marked-off data that the model is told not to obey. This lowers the risk of prompt injection but cannot remove it. A model's reply can do nothing by itself: it is only shown or saved.
- Source references come from stored passages, so the model can't invent one.
- Document text goes to Groq to be processed, and for long documents to Cloudflare for matching.

## Abuse limits

See the limits in `API_DOCUMENTATION.md`.

## Known gaps

- The token is kept in `localStorage`, because the app and API are on different sites. A script injected into the app could read it.
- Images are at hard-to-guess but public Cloudinary links.
- Email addresses aren't verified, and sign-up says when one is taken.
- Short-term rate limits reset when the server restarts.
- Images have no allowance for the app as a whole, only per account, so many accounts could use up provider credits.
- No account deletion or admin screen.
- The client's development and export libraries carry 2 moderate and 2 high advisories (`npm audit`, 1 January 2027): `postcss-selector-parser` through `@tailwindcss/typography` (build time) and `image-size` through `pptxgenjs`. Fixing them needs a breaking upgrade. The server audit is clean.

## Reporting a problem

Open an issue on the repository without including secrets or other people's data.
