# Krikbuzz Live 🏏

A mobile-first, real-time cricket match centre with a ball simulator, WebSocket replay, fan predictions, leaderboard, moderated chat and data-grounded AI Q&A/commentary.

> The included `demo` match uses simulated demo data, not an official cricket feed.

## Stack
- Node.js 20+, Express REST API, native `ws` WebSocket server
- SQLite database stored automatically in `data/krikbuzz.sqlite` (no PostgreSQL installation or database server required)
- JWT bearer authentication + bcrypt password hashing; server-enforced `fan`/`admin` roles
- Vanilla HTML/CSS/JS responsive client
- Optional OpenAI-compatible LLM endpoint

## Run locally on Windows PowerShell
1. Install Node.js 20+.
2. Open PowerShell in this project folder.
3. Copy the example environment file and open it:
   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```
4. Set `JWT_SECRET` to a long random value and `ADMIN_EMAIL` to the email address you want to use for the admin account. No database password or PostgreSQL setup is needed. AI settings are optional.
5. Install and run:
   ```powershell
   npm install
   npm test
   npm run dev
   ```
6. Open http://localhost:3000. The `demo` match creates a ball approximately every 3 seconds. Register with the exact `ADMIN_EMAIL` address to obtain the admin role; other accounts are fans.

The SQLite database is created automatically at `data/krikbuzz.sqlite`. Keep the `data` folder if you want to preserve local users and match history. It is excluded from Git by default.

## API contract
- `GET /api/health` → `{ "status": "ok" }`
- `POST /api/auth/signup` `{email,password,name}` and `POST /api/auth/login` `{email,password}` → `{token,user}`
- `GET /api/matches`
- `GET /api/matches/:id/balls?since=<seq>` → `{balls:[...]}`
- `GET /ws?matchId=<id>&since=<seq>` → ordered replay and live ball/chat messages
- `POST /api/matches/:id/predictions` `{innings,over,bucket}` where bucket is `0-5`, `6-10`, or `11+`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{text}` (5 messages / 10 seconds; blocked content returns HTTP 422)
- `POST /api/matches/:id/ask` `{question}` → `{answer,source}`
- `POST /api/matches/:id/simulate` admin-only

All protected endpoints require `Authorization: Bearer <token>`.

## Deploy on Render
The app can run as a Render Node Web Service with build command `npm install` and start command `npm start`. Set `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_EMAIL`, and `SIMULATOR_INTERVAL_MS=3000` in Environment. AI variables are optional.

**Persistence warning:** SQLite stores data in a local file. Render's ordinary ephemeral filesystem can be reset during redeploys/restarts. To preserve users and match history on Render, attach a persistent disk mounted at the application's `data` directory (where supported by your plan), or use a managed database. The app itself does not require PostgreSQL.

## GitHub commands (PowerShell)
```powershell
git init
git add .
git commit -m "Build Krikbuzz Live cricket match centre"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/krikbuzz-live.git
git push -u origin main
```
Never commit `.env`, API keys or production secrets.
