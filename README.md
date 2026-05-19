# sPlanePriceKaka

Vietnam flight price comparison + email alerts. Standalone Vite + React SPA with an Express dev server and Vercel API routes (same handler code).

## Stack
- React 19 + Vite 6 + Tailwind v4, Framer Motion, React Router, React Hook Form, Zod
- Supabase Auth (email + password) on the SPA, validated server-side via `Authorization: Bearer <access_token>`
- Express (`server/index.ts`) for `npm run dev`; Vercel functions in `api/*` import the same handlers
- Amadeus Flight Offers Search adapter, Resend email, Supabase persistence

## Quick start
```bash
cp .env.example .env   # fill in Supabase, Amadeus, Resend, CRON_SECRET
npm install
npm run dev            # web :3000, API :8787
```
Without provider credentials the API serves deterministic mock offers and auth is disabled — the SPA renders an "auth not configured" banner on /login.

## Routes
- `/` — flight search (anonymous OK; "Alert me" requires sign-in)
- `/login`, `/signup` — Supabase email + password
- `/alerts` — saved alerts (protected)
- `/settings` — profile + provider status (protected)
- `/api/health`
- `/api/flights/search` (anonymous; writes history only when authed)
- `/api/alerts` (CRUD), `/api/alerts/[id]`, `/api/alerts/check`
- `/api/profile` (GET/PATCH)
- `/api/notifications/email`

## Auth model
- Production: SPA sends `Authorization: Bearer <supabase access_token>`. Server calls `supabase.auth.getUser(token)` to validate.
- `/api/alerts/check` accepts either a signed-in user or `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron). Without a secret set, only signed-in users can trigger it.
- Local dev escape hatch: set `ALLOW_DEV_AUTH=true` and `DEV_USER_ID=…` to skip Supabase and trust an `x-user-id` header. Off by default; production deploys must leave it false.

## Database
Run `supabase/schema.sql` in Supabase SQL editor. RLS is on every user-facing table; the server uses the service-role key for the alerts/check pipeline. The unique index on `flight_alert_notifications(alert_id, channel, fingerprint)` enforces dedup.

## Vercel
`vercel.json` declares `outputDirectory: dist`, an SPA rewrite, and a 15-minute cron on `/api/alerts/check`. Set every key from `.env.example` in Project Settings → Environment Variables. Cron requests carry `Authorization: Bearer ${CRON_SECRET}` automatically.

## Notes
- Prices are comparison estimates from the provider, not guaranteed checkout prices.
- All UI prices render in VND. Provider amounts get normalized to VND at the adapter boundary.
- Email is the only live channel in v1. SMS is wired through the schema for later.

