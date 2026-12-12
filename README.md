# Work Done Tracker

A minimalist, dark-mode daily work & study hours tracker built with **React (Vite + Tailwind CSS)**, **FastAPI**, and **PostgreSQL**.

## Features
- **Custom Increment/Decrement Steps**: Track in `30 mins` up to `23h` steps, clamped cleanly to `0h`–`24h`.
- **Zero Data Loss**: Pending hours and selected step persist in `localStorage` across refreshes, tab switches, and History navigation until saved to the backend.
- **Additive Daily Logs (`DD-MM-YYYY`)**: Multiple submissions on the same calendar date add together (enforcing a strict 24-hour / 1440-minute daily cap).
- **Monthly & Daily History**: Grouped newest-first (e.g. `Dec 26`, `Nov 26`) with inline Edit (30-min steps) and Delete.
- **Persistent 30-Day Sessions**: `HttpOnly` JWT cookies with strict per-user SQL isolation (`user_id`).
- **Cold-Start Friendly**: Displays `"Waking up server..."` when free-tier backend requests take longer than 2 seconds.

---

## Local Development

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env (for quick local testing without Postgres, use DATABASE_URL=sqlite:///./dev.db)

# Seed the 2 initial user accounts defined in .env
python seed_users.py

# Start the API server
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
cd backend
pytest
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

Run frontend unit tests:
```bash
cd frontend
npm test
```

---

## Free-Tier Deployment Guide

### 1. Database (Neon or Supabase)
1. Create a free PostgreSQL database and copy the connection string (`postgresql://...`).

### 2. Backend (Render or Koyeb)
1. Create a Web Service rooted at `backend/`.
2. **Build Command**: `pip install -r requirements.txt`
3. **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. **Environment Variables**:
   - `DATABASE_URL` = your Neon/Supabase Postgres URL
   - `JWT_SECRET_KEY` = long random secret string
   - `CORS_ORIGINS` = `https://your-app.vercel.app` (exact frontend origin, never `*`)
   - `COOKIE_SECURE` = `true`
   - `COOKIE_SAMESITE` = `none`
   - `SEED_USER1_USERNAME`, `SEED_USER1_PASSWORD`, `SEED_USER2_USERNAME`, `SEED_USER2_PASSWORD`
5. Run `python seed_users.py` once (via Render Shell or locally pointing `DATABASE_URL` at Neon/Supabase).

### 3. Frontend (Vercel)
1. Import the repository rooted at `frontend/`.
2. **Environment Variable**:
   - `VITE_API_BASE_URL` = `https://your-backend.onrender.com`
3. Deploy — `frontend/vercel.json` handles SPA rewrites automatically.
