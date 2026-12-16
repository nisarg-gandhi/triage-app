# Triage

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.136-009688?style=flat&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?style=flat&logo=postgresql&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-gpt--oss-F55036?style=flat)

**A support ticket app where an LLM sorts each ticket and drafts a reply, and people make the final decisions.**

**Live demo: [triage-lilac.vercel.app](https://triage-lilac.vercel.app)**. You can [submit a ticket](https://triage-lilac.vercel.app/submit-ticket) without an account.

![A support ticket with its message, an editable reply draft, and the AI's answer shown as a triage tag: Refund Request, 92% sure, High urgency](docs/screenshots/ticket.png)

## What it does

When a customer submits a ticket, the AI:

- picks one of seven categories, an urgency and a sentiment
- gives a confidence score and a short reason
- writes a draft reply for an agent to review

The app then suggests an agent. An admin assigns the ticket, and the assigned agent edits and sends the reply. Tickets with a confidence below 0.70 are marked for human review.

| Role | Can do |
|---|---|
| Customer | Submit tickets, follow their progress live, read replies |
| Agent | Work through a queue, edit and send replies, change status, rate the AI's answer |
| Admin | See all tickets, assign agents, view analytics, export to CSV |

| Ticket list | Dashboard |
|---|---|
| ![Ticket list with status, category and urgency for each ticket](docs/screenshots/tickets.png) | ![Dashboard with ticket counts, tickets per day and tickets by category](docs/screenshots/dashboard.png) |

The screenshots use made-up tickets. The design borrows the paper tags used in medical triage: black on white, with colour kept for what needs attention.

## How it works

```
Customer submits a ticket (React)
        │
        ▼
FastAPI saves it and replies straight away
        │
        ▼  in the background
Groq classifies the ticket ──► code checks the answer ──► Groq drafts a reply
        │
        ▼
Labels, draft and suggested agent are saved, and open pages update live
        │
        ├── confidence 0.70 or higher ──► ready for an admin to assign
        └── below 0.70, or a bad answer ──► marked "needs review"
```

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, on Vercel |
| Backend | FastAPI, SQLAlchemy, Pydantic, on Render |
| Database | PostgreSQL on Supabase |
| AI | Groq: `openai/gpt-oss-120b` to classify, `openai/gpt-oss-20b` for drafts |
| Live updates | Server-Sent Events |

## Design decisions

**The AI's answer is never trusted as it is.** Code checks the category, urgency and confidence. An invented category or an impossible score is replaced with a safe value, and the ticket goes to a person. Drafts can't be checked that way, so an agent always reviews them before sending.

**Tickets are saved before the AI runs.** The app used to wait for two AI calls before saving, so a crash could lose the ticket. Now it saves first and classifies in the background. If the server restarts halfway, it finds the unfinished tickets and completes them.

**Open pages don't hold database connections.** Each open ticket page used to keep one for its live updates, so 15 open pages froze the app. The connection is now released after the permission check. In a local test, 100 open pages worked.

**Permissions are checked in the backend.** Customers get their own response format, so the unsent draft, confidence score and AI reasoning never reach their browser.

**Failures are visible.** `/health` checks the database and `/health/ai` reports whether the last AI calls worked. An uptime monitor visits both and sends an email when one fails.

## Limits

- The AI's accuracy hasn't been measured yet. That's the next step, using a set of hand-labelled tickets.
- The confidence score is the model's own estimate, not a calculated probability.
- The app suggests agents but doesn't assign them by itself.
- It's built for one support team. There's no separation between companies.
- There's no migration tool yet. Tables are created at startup, and later changes to them are manual.
- It runs on free plans, including a daily limit on AI requests.

## Run it locally

You need Python 3.11+, Node.js 20.19+ (or 22.12+), a PostgreSQL database and a [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/nisarg-gandhi/triage-app.git
cd triage-app
```

**Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then fill in your values
uvicorn app.main:app --reload --port 8000
```

The tables are created on the first start. API docs are at `http://localhost:8000/docs`.

**Frontend**, in a second terminal from the repository root

```bash
cd frontend
npm install
cp .env.example .env            # then fill in your values
npm run dev
```

The app runs at `http://localhost:5173`. New accounts are customers. To make an admin or agent, change the account's `role` in the `users` table:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

### Environment variables

| Backend | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `GROQ_API_KEY` | Yes | Groq API key |
| `JWT_SECRET_KEY` | Yes | Random secret used to sign logins |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth client ID |
| `CORS_ORIGINS` | When deployed | Allowed frontend addresses, separated by commas |
| `GROQ_CLASSIFY_MODEL`, `GROQ_DRAFT_MODEL` | No | Change the AI models without changing code |
| `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Login token settings (default `HS256`, 60 minutes) |

| Frontend | Required | Description |
|---|---|---|
| `VITE_API_URL` | When deployed | Backend address (default `http://localhost:8000`) |
| `VITE_GOOGLE_CLIENT_ID` | Yes | The same Google client ID as the backend |

## Tests

The tests use a fake AI, so they need no Groq quota. From `backend/`:

```bash
python -m unittest discover tests
```

Tests that use the database are skipped unless `TEST_DATABASE_URL` points to a local PostgreSQL. With Docker:

```bash
docker run -d --rm --name triage-test-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:55432:5432 postgres:16-alpine
TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres python -m unittest discover tests
docker stop triage-test-pg
```

## Deploy

1. **Supabase:** create a project and copy its PostgreSQL connection string.
2. **Render:** create a Web Service with the root directory `backend`, the build command `pip install -r requirements.txt` and the start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add the backend variables, with `CORS_ORIGINS` set to your frontend address.
3. **Vercel:** import the repository with the root directory `frontend`, and add the frontend variables.

## License

[MIT](LICENSE)
