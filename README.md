# ResearchPilot AI — Universal Adaptive Intelligence & Andhra Pradesh Higher Education Portal

Full-stack **React 19 + TypeScript + Tailwind CSS v4 + Express + SQLite3 (WAL) + Hybrid RAG (BM25 + Vector RRF) + OpenRouter (Meta Llama 3.3 70B Instruct)** intelligent assistant and Andhra Pradesh Higher Education Intelligence Portal.

---

## Project Architecture

```text
researchpilot-ai/
├── index.html                  # Vite SPA entry point
├── package.json                # Dependencies, Node >=22.6.0 engine, scripts
├── package-lock.json           # Deterministic npm lockfile (zero peer conflicts)
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite + React + Tailwind v4 configuration
├── server.ts                   # Express full-stack entry point (API + SPA static server)
├── Dockerfile                  # Production Node 22 container (includes better-sqlite3 build tools)
├── railway.json                # Single-service Railway deployment & healthcheck config
├── .dockerignore               # Docker build exclusions
├── .env.example                # Environment variable template (no secrets)
├── .gitignore                  # Git exclusions (secrets, runtime DB, build artifacts)
├── .nvmrc                      # Node 22 LTS version pin
├── shared/
│   └── genuiSchema.ts          # Shared Zod GenUI schemas used by both frontend & backend
├── public/
│   └── assets/
│       └── hero-campus-students.png
├── src/                        # Complete React + TypeScript Frontend (28 files)
│   ├── pages/                  # Landing, Assistant, Dashboard, Explorer, Compare, Eligibility, Courses, Scholarships, Documents, Knowledge, Saved/Help, Settings, Admin
│   ├── components/             # AppShell, CosmicHoloField (3D), RichResponseRenderer, GenUiRenderer, MermaidDiagram, ChatCollegeWidgets, AiSideDrawer, AuthModal
│   ├── context/                # PortalContext (theme, auth, language, preferences)
│   ├── services/               # Typed REST/SSE API client & ZIP download helper
│   └── types/                  # Shared frontend TypeScript models
└── server/                     # Complete Express + SQLite + AI Backend (15 files)
    ├── routes/api.ts           # REST endpoints, SSE streaming, auth, RBAC, ZIP export
    ├── agents/                 # Supervisor router, specialized admission agents, response quality validator
    ├── ai/provider.ts          # OpenRouter (Llama 3.3 70B), Gemini live web grounding, Groq support
    ├── db/                     # SQLite3 WAL schema + 172 institutions (168 AP across 16 streams) + APHERMC fees
    ├── rag/                    # Hybrid BM25 + dense vector RRF search engine
    ├── security/auth.ts        # Password hashing, session tokens, rate limiting, prompt-injection defense
    ├── services/projectExport.ts
    └── tools/universalTools.ts # Universal intent recognition, deterministic math & structured data tools
```

---

## 1. Local Setup on Windows & VS Code

### Prerequisites
1. Install **Node.js 22 LTS** (v22.6.0 or newer) from [https://nodejs.org/](https://nodejs.org/).
2. Install **VS Code** from [https://code.visualstudio.com/](https://code.visualstudio.com/).
3. *(Optional for native compilation on Windows if prebuilt `better-sqlite3` binaries are unavailable)*: Install Visual Studio Build Tools ("Desktop development with C++").

### Run Locally (VS Code Integrated Terminal / PowerShell)
1. Extract `ResearchPilot-AI-Complete-Deployment-Ready.zip` and open the extracted `researchpilot-ai` folder in **VS Code**.
2. Open a terminal (`Ctrl + \``) and install dependencies:
   ```powershell
   npm ci
   ```
3. Create your local `.env` file from the template:
   ```powershell
   Copy-Item .env.example .env
   ```
4. Open `.env` in VS Code and set your OpenRouter API key:
   ```env
   AI_PROVIDER=openrouter
   OPENROUTER_API_KEY=your_openrouter_api_key_here
   OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
   OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct
   ```
   *(Optional: add `GEMINI_API_KEY` to enable Live Google Search grounding.)*
5. Start the development server:
   ```powershell
   npm run dev
   ```
6. Open [http://localhost:3000](http://localhost:3000) in your browser.
   - The SQLite database (`./data/researchpilot.db`) and all 172 institutions, APHERMC fee records, historical cutoffs, scholarships, and Hybrid RAG chunks are initialized automatically on first startup.

### Test Production Build Locally
```powershell
npm run lint
npm run build
$env:NODE_ENV="production"; npm start
```
*(On macOS/Linux: `NODE_ENV=production npm start`)*

---

## 2. Push to GitHub

1. Create a new empty repository on GitHub (do **not** add a README or `.gitignore` on GitHub).
2. In your VS Code terminal inside `researchpilot-ai/`:
   ```bash
   git init
   git branch -M main
   git add .
   git status
   ```
   Verify that `.env`, `node_modules/`, `dist/`, and `data/*.db*` are **NOT** listed in `git status`.
3. Commit and push:
   ```bash
   git commit -m "Initial commit: ResearchPilot AI full-stack deployment ready"
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```

---

## 3. Deploy to Railway (Single Service)

ResearchPilot AI serves both the compiled React frontend (`dist/`) and the Express REST/SSE API (`/api/*`) from a single Node 22 service using `Dockerfile` and `railway.json`.

### Step-by-Step Railway Deployment
1. Log in to [https://railway.com/](https://railway.com/) and click **New Project → Deploy from GitHub repo**.
2. Select your `ResearchPilot AI` repository. Railway automatically detects `railway.json` and `Dockerfile`.
3. **Add a Persistent Volume for SQLite** (recommended so user accounts, chat history, saved colleges, and uploads persist across redeploys):
   - Open your service → **Volumes → Add Volume**.
   - Set **Mount Path** to: `/data`
4. **Configure Environment Variables** (Service → **Variables** tab):

| Variable | Required | Recommended Value on Railway |
| :--- | :--- | :--- |
| `NODE_ENV` | Yes | `production` |
| `AI_PROVIDER` | Yes | `openrouter` |
| `OPENROUTER_API_KEY` | Yes | Your OpenRouter API key (`sk-or-v1-...`) |
| `OPENROUTER_BASE_URL` | Yes | `https://openrouter.ai/api/v1` |
| `OPENROUTER_MODEL` | Yes | `meta-llama/llama-3.3-70b-instruct` |
| `DATABASE_PATH` | Recommended | `/data/researchpilot.db` *(matches Volume mount `/data`)* |
| `GEMINI_API_KEY` | Optional | Your Gemini API key *(enables Live Web Search grounding)* |
| `GROQ_API_KEY` | Optional | Your Groq API key *(only if `AI_PROVIDER=groq`)* |
| `ADMIN_PASSCODE` | Optional | Custom strong admin passcode *(if unset, uses first-run claim)* |
| `APP_URL` | Optional | `https://<your-service>.up.railway.app` |

> **Note:** Railway automatically injects `PORT` and `RAILWAY_PUBLIC_DOMAIN`. The server binds to `0.0.0.0` on `process.env.PORT` automatically.

5. **Generate a Public Domain**:
   - Open Service → **Settings → Networking → Generate Domain**.
6. **Verify Deployment**:
   - Visit `https://<your-service>.up.railway.app/api/health` — you should see `{"status":"ok","database":"sqlite3_wal_connected",...}`.
   - Visit `https://<your-service>.up.railway.app/` to use the live portal.

---

## Security Notes
- Never commit `.env` or real API keys to version control.
- All AI provider calls execute strictly server-side; API keys are never sent to the browser.
- Uploaded user files are stored under the `uploads/` subdirectory next to `DATABASE_PATH` (inside `/data/uploads` on Railway).
