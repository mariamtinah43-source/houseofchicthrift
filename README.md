# House of Chic Thrift

Curated one-of-a-kind thrift storefront built with Next.js 16, Tailwind CSS v4, and Supabase.

## Local Development (`pnpm`)

```bash
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

Or check types & production build:

```bash
pnpm typecheck
pnpm build
pnpm start
```

## Supabase Setup

1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`supabase-schema.sql`](./supabase-schema.sql).
3. Copy your project API keys (**Project Settings → API**) into `.env` (locally) and Vercel **Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

## Deploying on Vercel

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (framework preset: **Next.js**, package manager: **pnpm** via `vercel.json` & `pnpm-lock.yaml`).
3. Configure Environment Variables in Vercel:
   - `ADMIN_PASSWORD` — password for `/admin/login`
   - `ADMIN_SESSION_SECRET` *(optional)* — separate HMAC signing secret for admin session cookies
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` *(optional on Vercel; falls back to `VERCEL_PROJECT_PRODUCTION_URL`)*
   - `RESEND_API_KEY`, `RESEND_FROM`, `NOTIFY_EMAIL` *(optional email notifications)*
4. Deploy and check `/api/health` and `/admin/settings` to confirm all backend connections show **Connected**.
