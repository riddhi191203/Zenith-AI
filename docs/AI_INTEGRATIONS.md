# AI integrations

## Text: the AI layer

All text requests go through `server/services/ai/`.

| File | Job |
|---|---|
| `aiService.js` | `generate()`: daily limits, model choice, fallback, cut-off checks, streaming |
| `registry.js` | Each task's tier, token budget and temperature |
| `providers/groq.js` | The Groq client and its two models |
| `usage.js` | Daily limits, stored in `ai_requests` |

Prompts are in `server/services/prompts.js` and `resume.js`.

### Models

| Tier | Default | Change with | Tasks |
|---|---|---|---|
| heavy | `openai/gpt-oss-120b` | `GROQ_MODEL` | Articles, prompt writing and shortening, resume reports, documents, slide decks, brand ideas |
| light | `openai/gpt-oss-20b` | `GROQ_LIGHT_MODEL` | Titles, image-prompt improving, section rewrites, social posts, workflow captions |

If a model is busy, missing, unreachable or returns a server error, the other one is tried once. A rejected request or a timeout is not retried. Text never goes to a second provider.

### Limits

| Limit | Default | Change with |
|---|---|---|
| Per account, any 24 hours | 20 | `AI_DAILY_LIMIT_PER_USER` |
| Whole app, any 24 hours | 180 | `AI_DAILY_LIMIT` |
| Images per account, any 24 hours | 20 | `AI_IMAGE_DAILY_LIMIT_PER_USER` |
| Per account, 15 minutes (all AI routes) | 40 | code |
| Per network, 15 minutes (all AI routes) | 100 | code |

- Image generation, background removal and workflow image steps share the image allowance, which is separate from the text one. There is no image limit for the app as a whole.
- A request the provider refused is not counted. A cut-off reply is, because it used the allowance.
- An identical request from the same account is refused with 409 while the first is running.
- Over a daily limit the reply is 429 with the approximate wait.
- `ai_requests` stores the account, task, model, token count and a hash of the input. No prompt or reply text.

Groq's own free limits are 100 requests and 200,000 tokens a day and 8,000 tokens a minute, per model ([rate limits](https://console.groq.com/docs/rate-limits), checked 1 January 2027). They change, so check the console before raising the app's limits.

Each text step of a workflow is one request against these limits. Export uses none, and an image step counts against the image allowance.

## Documents

- The text is extracted on the server and cut into passages of up to 1,500 characters, each with its page, section or part. The file is then deleted.
- A long document is analysed one part (up to 14,000 characters) per request, plus one request to join the summaries.
- Questions about a long document send Groq the 8 best passages, ranked by shared words (Postgres full-text search, English stemming) and by meaning (Cloudflare Workers AI `@cf/baai/bge-m3`, stored with `pgvector`).
- Text reaches Cloudflare only when a long document is first asked about, and each question after that. Without `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, or if Cloudflare fails, matching is by words only.
- The model is told to treat the text as data and ignore instructions in it. This lowers the risk of prompt injection but cannot remove it.
- References come from the stored passages. A passage number the model invents is dropped.
- Limits: 5 MB, 100 pages, 120,000 characters, 20 documents per account.

## Images and files

| Provider | Use | Key |
|---|---|---|
| Pollinations | Image generation (keyless address) | None |
| ClipDrop | Background removal, one credit per image | `CLIPDROP_API_KEY` |
| Cloudinary | Image storage | `CLOUDINARY_*` |
