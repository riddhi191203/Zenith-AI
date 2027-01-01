# Zenith AI 🚀

Zenith AI is a full-stack AI workspace: writing, images, documents, slides, brand kits and multi-step workflows behind one account, with the results kept together. All tools are free, within daily allowances. React and Vite on the front, Express and Postgres behind.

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

- AI Image Generation (20 images a day per account, shared with background removal)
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

# Optional: long-document questions match by meaning
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=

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
                                   ├─ Groq          all text generation
                                   ├─ Cloudflare    embeddings for long documents (optional)
                                   ├─ Pollinations  images
                                   ├─ ClipDrop      background removal
                                   ├─ Cloudinary    image storage
                                   └─ Brevo         password reset email
```

Prompts are built on the server and provider keys stay there.

| Document | What is in it |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit, and why |
| [API](docs/API_DOCUMENTATION.md) | Every route, its body and the limits |
| [Database](docs/DATABASE.md) | Tables and migrations |
| [AI integrations](docs/AI_INTEGRATIONS.md) | Models, allowances, document handling |
| [Security](docs/SECURITY.md) | What is in place and the known gaps |
| [Testing](docs/TESTING.md) | Suites and what they don't cover |
| [Deployment](docs/DEPLOYMENT.md) | Environment, release and rollback |
| [Changelog](docs/CHANGELOG.md) | What changed |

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
- Short-term rate limits are held in memory, so they reset when the server restarts
- No admin screen, account deletion or profile pictures
- A workflow moves on to its next step only while its page is open
- The free image service is slow, sometimes busy, and adds its own watermark
- The free Groq tier limits how long a resume and job description can be

## Tests

```bash
cd server
npm test
cd ../client
npm test
npm run lint
npm run test:e2e   # first time: npx playwright install chromium
```

They need no database or API keys. See [Testing](docs/TESTING.md).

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

# ☁️ Deployment

The API runs on Render (`render.yaml`) and the app on Vercel (`client/`). See [Deployment](docs/DEPLOYMENT.md) for the variables, the release steps and how to roll back.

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
