# Zenith AI 🚀

Zenith AI is a modern full-stack AI workspace that combines multiple AI-powered tools into one seamless platform. Built with a React + Vite frontend and an Express.js backend, the platform offers content generation, image processing, resume analysis, and a community-driven AI gallery experience.

---

## 🌐 Live Demo

- **Frontend:** https://zenith-ai-seven.vercel.app
- **Backend API:** https://zenith-ai-i6hc.onrender.com

---

# ✨ Features

## 🤖 AI Content Tools

- Content Studio: topic to finished article
- Projects: history, search, editing and PDF export
- Blog Title Generator
- Prompt Lab: turn a plain idea into a clear prompt, or shorten a prompt to use fewer tokens
- Resume Review & Analysis
- Smart AI Responses using Groq API
- Workflow Studio: chain article, titles, captions, image and export steps, run them on any topic, edit or redo each result
- Social Studio: Instagram, LinkedIn and X posts with hashtag ideas, autosaved drafts, a calendar, CSV and Markdown export. Nothing is published to any network
- Workspace: named projects for anything you make, search, filter and sort across all tools, recent activity
- Brand Studio: name and tagline ideas, palettes with contrast checks, logo marks, font pairings, a ZIP kit and a printable guide
- Presentations: slides from a topic, a document or blank; edit, reorder, 4 themes and 4 layouts, your own images, PowerPoint and PDF export
- Documents: upload a PDF, DOCX or TXT for a summary, key points, action items, answers with page or section references, and comparisons. Only the text is stored; it is sent to Groq to be processed

## 🎨 AI Image Tools

- AI Image Generation
- Background Removal
- Cloud-based Image Storage with Cloudinary

## 👤 Authentication System

- User Registration & Login
- JWT-based Authentication
- Forgot Password & Reset Password
- Protected API Routes

## 📊 Dashboard & Community

- Personalized User Dashboard
- Community Gallery for Shared AI Creations
- Responsive Modern UI

## ⚡ Developer Experience

- React 19 + Vite Frontend
- Express.js REST API
- PostgreSQL (Neon Database)
- Modular Code Structure
- Environment-based Configuration

---

## 🌓 Interface

* Light, dark and system themes, remembered in the browser
* Grouped sidebar on desktop, drawer on phones
* Design tokens and component rules are in `DESIGN.md`

---

# 🛠️ Tech Stack

## Frontend

- React 19
- Vite
- Tailwind CSS
- Axios
- React Router DOM

## Backend

- Node.js
- Express.js
- PostgreSQL (Neon)
- JWT Authentication
- Multer
- Cloudinary
- Groq API
- ClipDrop API

---

# 📁 Project Structure

```bash
Zenith-AI/
│
├── client/        # React + Vite Frontend
├── server/        # Express Backend API
│
└── README.md
```

---

# ⚙️ Environment Variables

## Client (`client/.env`)

```env
VITE_API_URL=http://localhost:3000
```

## Server (`server/.env`)

```env
PORT=3000
CLIENT_URL=http://localhost:5173

JWT_SECRET=replace_with_a_long_random_secret

DATABASE_URL=your_neon_database_url

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

CLIPDROP_API_KEY=your_clipdrop_api_key

GROQ_API_KEY=your_groq_api_key

# Password reset emails (https://www.brevo.com)
BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM=your_verified_sender@example.com
```

---

# 📦 Installation

## Clone the Repository

```bash
git clone https://github.com/riddhi191203/Zenith-AI.git
cd Zenith-AI
```

## Install Frontend Dependencies

```bash
cd client
npm install
```

## Install Backend Dependencies

```bash
cd ../server
npm install
```

---

# 🚀 Running Locally

## Set up the database

Copy `server/.env.example` to `server/.env` (and `client/.env.example` to `client/.env`), fill it in, then:

```bash
cd server
npm run migrate
```

Schema changes live in `server/migrations/`. Each file runs once; `npm start` applies new ones automatically. `npm run dev` does not.

## Start Backend Server

```bash
cd server
npm run dev
```

## Start Frontend

Open another terminal:

```bash
cd client
npm run dev
```

Frontend will run on:

```bash
http://localhost:5173
```

---

# 🧭 Architecture

```
React (Vite, Vercel)  →  Express API (Render)  →  Neon Postgres
                                   ├─ Groq          articles, titles, section rewrites, prompts, resume reports
                                   ├─ Pollinations  images
                                   ├─ ClipDrop      background removal
                                   ├─ Cloudinary    image storage
                                   └─ Brevo         password reset email
```

- `server/routes` → `controllers` → `services` (AI layer, prompts, resume report, image cleanup, usage)
- Prompts are built on the server; the client only sends topics and options
- Provider keys stay on the server
- Tables: `users`, `password_reset_tokens`, `creations`, `projects`, `comments`, `bookmarks`, `reports`, `usage_events`, `ai_requests`, `workflows`, `workflow_runs`, `workflow_run_steps`, `social_drafts`, `documents`, `document_chunks`, `document_answers`, `presentations`, `brand_kits`, `folders`, `folder_items` (and the `work_items` view)
- AI limits: 20 text requests per account and 180 for the whole app in any 24 hours, plus 40 per account and 100 per network every 15 minutes. All tools are free. Details in `docs/AI_INTEGRATIONS.md`

# 🛡️ Security

- Passwords hashed with bcrypt; a password change or reset signs out other devices
- Every private route checks the account on each request, and every item query is limited to its owner
- Inputs validated with Zod; uploads checked by file content and size
- Helmet headers, a CORS allow-list and errors without internal details
- Uploaded resumes and images are deleted from the server after processing

# ⚠️ Known Limitations

- Sign-in tokens are kept in `localStorage`, because the app and API are on different sites
- Images are stored at hard-to-guess but public Cloudinary links
- Registration says when an email is already taken, and emails are not verified
- Rate limits are held in memory, so they reset when the server restarts
- No admin screen, account deletion or profile pictures
- The free image service is slow, sometimes busy, and adds its own watermark
- The free Groq tier limits how long a resume and job description can be

# 🔐 Authentication API

## Available Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register User |
| POST | `/api/auth/login` | Login User |
| POST | `/api/auth/forgot-password` | Send Reset Link |
| POST | `/api/auth/reset-password` | Reset Password |
| GET | `/api/auth/me` | Get Current User |
| PATCH | `/api/auth/profile` | Change name |
| POST | `/api/auth/change-password` | Change password |

## Tool Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/generate-article` | Article, optionally streamed |
| POST | `/api/ai/rewrite-section` | Rewrite one article section |
| POST | `/api/ai/generate-blog-title` | Titles (1 to 15) |
| POST | `/api/ai/generate-image` | Image with style and aspect ratio |
| POST | `/api/ai/enhance-prompt` | Improve an image prompt |
| POST | `/api/ai/generate-prompt` | Structured prompt from a plain idea |
| POST | `/api/ai/optimize-prompt` | Shorten a prompt to use fewer tokens |
| POST | `/api/ai/remove-image-background` | Transparent PNG |
| POST | `/api/ai/resume-review` | PDF report, with optional job description |
| POST | `/api/user/save-article` | Save or update your article |
| POST | `/api/user/save-post` | Save a Content Studio post |
| POST | `/api/user/set-publish` | Publish or unpublish your image or post |
| GET | `/api/user/stats` | Dashboard counts and recent work |
| GET | `/api/user/history` | Search, filter, sort and page your work |
| GET, PATCH, DELETE | `/api/user/creations/:id` | Open, rename or delete one item |
| GET, POST | `/api/projects` | List or create Content Studio projects |
| GET, PATCH, DELETE | `/api/projects/:id` | Open, autosave or delete a project |

## Workflow Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/workflows/step-types` | The step types |
| GET, POST | `/api/workflows` | List or create |
| GET, PATCH, DELETE | `/api/workflows/:id` | Open, edit or delete |
| POST | `/api/workflows/:id/duplicate` | Copy a workflow |
| GET, POST | `/api/workflows/:id/runs` | Run history, or start a run |
| GET, DELETE | `/api/workflows/runs/:id` | Open or delete a run |
| POST | `/api/workflows/runs/:id/steps/:position/run` | Run or redo one step |
| PATCH | `/api/workflows/runs/:id/steps/:position` | Edit a step's result |

A run moves from step to step only while its page is open. Reopen it to continue.

## Social Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/social/generate` | Post variations and hashtags |
| GET, POST | `/api/social/drafts` | List or create drafts (up to 500) |
| GET, PATCH, DELETE | `/api/social/drafts/:id` | Open, save or delete a draft |

## Document Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| GET, POST | `/api/documents` | List and search (`q`), or upload (`document`, up to 5 MB) |
| GET, DELETE | `/api/documents/:id` | Open or delete |
| POST | `/api/documents/:id/analyse` | Do the next part of the analysis |
| POST | `/api/documents/:id/ask` | Ask a question |
| POST | `/api/documents/:id/compare` | Compare with another document |

## Presentation Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| GET, POST | `/api/presentations` | List, or create from a topic, a document or blank |
| GET, PATCH, DELETE | `/api/presentations/:id` | Open, save or delete |

## Brand Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| GET, POST | `/api/brands` | List, or create from a brief or blank |
| GET, PATCH, DELETE | `/api/brands/:id` | Open, save or delete |

## Workspace Routes

All need a signed-in user.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/workspace/items` | Everything made: `q`, `type`, `folder`, `sort`, `page` |
| PUT | `/api/workspace/items/folder` | Put an item in a project, or take it out |
| GET, POST | `/api/workspace/folders` | List or create projects |
| PATCH, DELETE | `/api/workspace/folders/:id` | Rename or delete; items are kept |

## Community Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/community/posts` | Feed: `sort`, `view`, `type`, `style`, `creator`, `q`, `page` |
| GET, PATCH | `/api/community/posts/:id` | Post with comments; owner edits caption and tags |
| POST | `/api/community/posts/:id/like` | Like or unlike |
| POST | `/api/community/posts/:id/bookmark` | Save or unsave |
| POST | `/api/community/posts/:id/comments` | Comment |
| POST | `/api/community/posts/:id/report` | Report |
| DELETE | `/api/community/comments/:id` | Comment author or post owner |

A post is hidden from others once three different accounts report it. To restore one, set `creations.hidden` to `false` and delete its rows in `reports`.

## Authentication Details

- JWT tokens expire after **1 day**
- Tokens are stored in browser `localStorage`
- Protected routes use:

```bash
Authorization: Bearer <token>
```

- Changing or resetting a password signs out every other session
- Errors return `{ "success": false, "message": "..." }` with a matching HTTP status

## Tests

```bash
cd server
npm test
cd ../client
npm test
npm run lint
npm run test:e2e   # first time: npx playwright install chromium
```

The browser tests start their own servers on ports 3997 and 5175, with an in-memory database and fake AI and image services. After a failure, `npx playwright show-report` shows what happened.

Tests run on an in-memory Postgres, so they need no database or API keys.

---

# 🖼️ AI Image Processing

Zenith AI integrates multiple AI services for image processing:

## ClipDrop API

- Background Removal

## Cloudinary

- Image Uploads
- CDN Image Storage

---

# 📄 Resume Review System

The Resume Review feature supports:

- PDF Resume Upload
- PDF Parsing
- AI-powered Resume Feedback
- Skill & Content Analysis

---

# 🏗️ Production Build

## Build Frontend

```bash
cd client
npm run build
```

## Start Backend Production Server

```bash
cd server
npm start
```

---

# ☁️ Deployment Guide

## Backend Deployment (Render)

You can deploy the backend using the included `render.yaml` file or manually create a Render Web Service.

### Render Configuration

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Runtime | Node.js 22+ |

### Required Environment Variables

```env
CLIENT_URL=https://your-vercel-app.vercel.app

JWT_SECRET=replace_with_a_long_random_secret

DATABASE_URL=your_neon_database_url

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

CLIPDROP_API_KEY=your_clipdrop_api_key

GROQ_API_KEY=your_groq_api_key

BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM=your_verified_sender@example.com
```

---

## Deploy Checklist

1. In Render, set `NODE_VERSION` to `22` and the start command to `npm start` (it applies database migrations first).
2. Deploy the backend and frontend together; older versions of one don't work with the other.
3. Check the API: `cd server && npm run smoke -- https://your-api.onrender.com`
4. On the live site: sign in, generate titles, open Projects and Community.

To roll back, redeploy the previous commit on both. The migrations only add tables and columns, so older code keeps reading the database.

---

## Frontend Deployment (Vercel)

Deploy the `client` folder to Vercel.

### Required Environment Variable

```env
VITE_API_URL=https://your-render-service.onrender.com
```

The included `vercel.json` file supports React Router route rewrites.

---

# 📌 Notes

- Shared API client automatically attaches JWT headers
- Multer handles file uploads
- Responsive UI optimized for desktop and mobile
- Centralized AI workspace design
- Scalable backend architecture

---

# 🤝 Contributing

Contributions, issues, and feature requests are welcome.

Feel free to fork the repository and submit pull requests.

---

# 📜 License

This project is licensed under the [MIT License](LICENSE).

---

# 👨‍💻 Author

Developed by **Riddhi Jain** 🚀
