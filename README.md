# HiramBayan (Hiraman ng Bayan)

Full-stack Filipino community tool-sharing app (mobile + web + API).  
**Tagline:** *Hiram ng gamit, tulong sa kapitbahay.*

## What it does

- **Easy account**: create account / log in with **full name + password** (no email). Full name required for safety.
- **Usage-based categories**: Plumbing, Electrical, Cleaning, Gardening, Carpentry, Painting, Automotive, Cooking, Events, Electronics, Other.
- **Post items**: Lend or Need, with photo (camera/gallery), category, description.
- **Fast hiram flow**: pick item -> set borrow days + intended use + return due date -> one-tap agreement -> submit.
- **Agreement record**: each borrow stores an accepted agreement snapshot (terms + consent timestamp).
- **Trust score**: starts at 100; late return deducts trust score (`-5/day`, max `-50`) when owner confirms return.
- **Bookings**: borrower/owner views, approve/decline/pickup/confirm return/cancel.
- **Reviews & reports**: API endpoints included.

## Structure

- `apps/mobile/` — Expo (React Native + Expo Router) for iOS, Android, and web.
- `apps/api/` — Node.js + Express + TypeScript API with Prisma + SQLite.
- `PLAN.md` — product/architecture plan.

## Local dev

### API
```bash
cd apps/api
npm install
cp .env.example .env   # set JWT_SECRET
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run dev
```
API: `http://localhost:4000`

### Mobile / Web
```bash
cd apps/mobile
npm install
npm run web      # web
npm run android  # Android
npm run ios      # iOS (macOS)
```
Set API base URL in `apps/mobile/app.json` (`expo.extra.apiBaseUrl`).

> Windows PowerShell: if scripts are blocked, use `cmd /c npm.cmd ...` / `cmd /c npx.cmd ...`.

## Production

### Option A: Docker (API)
```bash
docker compose up --build
```
- API on port 4000, SQLite persisted in a Docker volume.
- Set a real `JWT_SECRET` and `CORS_ORIGIN` in `docker-compose.yml` / env.

### Option B: API host (Render/Fly/Railway/VPS)
- Build: `cd apps/api && npm ci --include=dev && npx prisma generate && npm run build`
- Start: `cd apps/api && npx prisma db push && npm run start`
- Env vars: `DATABASE_URL`, `JWT_SECRET`, `PORT`, `CORS_ORIGIN`, `NODE_ENV=production`
- For persistent SQLite use a mounted disk/volume; for managed DB switch Prisma provider to Postgres.

### Web (Expo static export)
```bash
cd apps/mobile
npm ci
npx expo export -p web
```
Deploy `apps/mobile/dist` to Vercel/Netlify/Cloudflare Pages. Set `expo.extra.apiBaseUrl` to your deployed API URL before export.

### Single-server option
If `apps/mobile/dist` exists next to the API, the API serves it automatically (see `apps/api/src/index.ts`).

## Key API endpoints

- `POST /auth/register` `{ name, password, area? }` (full name + password)
- `POST /auth/login` `{ name, password }`
- `GET /tools/categories`
- `GET /tools?category=plumbing&listingType=LEND`
- `POST /tools` (auth)
- `POST /uploads` (auth, base64 image data URL)
- `POST /bookings` (auth, requires `borrowDays`, `intendedUse`, `agreementAccepted: true`)
- `GET /bookings/mine` / `GET /bookings/incoming` (auth)
- `PATCH /bookings/:id/status` (auth)
- `PATCH /bookings/:id/return` (auth, owner confirms return; late return deducts trust)
- `GET /bookings/:id/agreement` (auth)
- `POST /reviews` / `GET /reviews/user/:id`
- `POST /reports` (auth)
