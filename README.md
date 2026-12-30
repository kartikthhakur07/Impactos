# ImpactOS

**Understand, explain, and improve your project.**

ImpactOS is an AI-powered developer learning workspace that turns any public GitHub repository you have built into a structured learning environment. Instead of generating more boilerplate code, ImpactOS helps students and developers understand their architecture, practise code-specific technical interviews (vivas), fix real weaknesses, and build consistent daily learning habits.

---

## Key Features

- **Project Intelligence:** Paste a public GitHub repository URL or pick one from your GitHub account to get a clear summary, categorized tech stack (frontend & backend), key technical concepts, and file-backed weak points. Results are cached by commit SHA so the same commit is not analyzed twice.
- **Architecture & Data Flow Diagrams:** Automatically extracts repository facts and renders interactive Mermaid **Architecture** flowcharts and **Data Flow** sequence diagrams, with clickable node/step explanations, copy Mermaid, SVG download, and regenerate support.
- **Five-Question Technical Viva (Text & Voice):** Generates 5 fresh, code-specific questions tied to real files in your repository. Answer by typing or using **Voice mode (`en-IN`)** via the Web Speech API, receive grading (`clear`, `partial`, or `missing`) with at most one follow-up, dispute a mark if needed, and review a final report of strong and weak topics.
- **Project Coach (Improvements):** Suggests up to 3 focused improvements grounded in your code and weak viva answers, complete with step-by-step guidance, curated learning resources, and **Check again** / **This is wrong** actions.
- **Daily Learning Planner & Heatmap:** Converts any improvement into small dated tasks with "done when" criteria on your free days, tracks your streak (rest days do not break streaks), visualizes 12 weeks of completed tasks on a GitHub-style heatmap, and supports optional evening email reminders in IST.
- **GitHub Sign-In, History & Settings:** Sign in with GitHub OAuth (public repositories only), browse your project-wise viva history in **History**, and manage your profile, saved projects, and preferences in **Settings**.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, GSAP (ScrollTrigger), Mermaid, Web Speech API (`en-IN`)
- **Backend:** Node.js, Express 4, Nodemailer
- **Database:** PostgreSQL (Supabase) via `pg`
- **AI (GroqCloud):** Task-segregated Groq API keys with automatic backoff & fallback (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b`)

---

## Project Structure

```text
Impactos/
├── client/                  # React + Vite frontend
│   ├── public/              # Brand logo & static assets
│   └── src/
│       ├── components/
│       │   ├── dashboard/   # Sidebar, New Project composer, Overview, Analysis, Actions
│       │   ├── landing/     # Editorial landing page, How It Works, Features, Footer
│       │   └── planner/     # Today's focus, Heatmap, Monthly Calendar, Reminders
│       ├── styles/          # Landing, Dashboard, and Planner design systems
│       ├── App.jsx          # Main application state & view routing
│       └── api.js           # API fetch wrapper with Bearer token & cookie support
├── server/                  # Express backend
│   ├── data/                # Curated free learning resources list
│   ├── services/            # GitHub, Groq AI, Viva, Diagrams, Improvements, Planner, Email
│   ├── db.js                # PostgreSQL schema & queries
│   └── index.js             # Express routes & server entry point
└── PROJECT_RULES.md         # Engineering & product rules
```

---

## Local Setup

### 1. Prerequisites
- Node.js 18+
- A PostgreSQL database (e.g. [Supabase](https://supabase.com))
- A [GitHub OAuth App](https://github.com/settings/developers) (callback URL: `http://localhost:5000/api/auth/github/callback`)
- At least one [Groq API key](https://console.groq.com)

### 2. Install dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Configure environment variables
Copy the example files and fill in your values (never commit real `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Key variables in `server/.env`:
- `DATABASE_URL` — PostgreSQL connection string
- `GROQ_API_KEY` — Primary Groq key (plus optional `GROQ_VIVA_API_KEY`, `GROQ_DIAGRAM_API_KEY`, `GROQ_IMPROVEMENTS_API_KEY` to segregate quotas)
- `GITHUB_CLIENT_ID` & `GITHUB_CLIENT_SECRET` — GitHub OAuth credentials
- `SESSION_SECRET` — Long random string for signing session tokens
- `CLIENT_URL` (`http://localhost:5173`) & `SERVER_URL` (`http://localhost:5000`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `CRON_SECRET` — Optional evening email reminders

### 4. Run locally
Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Frontend (http://localhost:5173)
npm --prefix client run dev
```

Verify the server is healthy at `http://localhost:5000/api/health`.

---

## Build for Production

```bash
npm --prefix client run build
```

For production deployment:
- **Frontend (Vercel):** Root directory `client`, build command `npm run build`, output directory `dist`, and set `VITE_API_URL` to your deployed backend URL.
- **Backend (Render):** Root directory `server`, build command `npm install`, start command `npm start`, and configure all `server/.env` variables in the Render dashboard.
- **Scheduled Reminders:** Trigger `POST /api/planner/run-reminders` with header `x-cron-secret: <CRON_SECRET>` using an external cron service (such as GitHub Actions or cron-job.org) if your host sleeps on idle.

---

## Privacy & Limitations

- **Public Repositories Only:** ImpactOS only analyzes public GitHub repositories and skips `node_modules`, build outputs, lock files, images/binaries, and `.env` files.
- **AI Provider Notice:** Repository snippets sent for analysis, diagrams, viva, and improvements use Groq's free-tier API and may be logged by the provider according to their free-tier terms.
