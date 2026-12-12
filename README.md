# TaskQuest
Next.js 14 + Tailwind + Supabase. Monochrome editorial UI (Syne / DM Sans / IBM Plex Mono).

## Run
1. `npm install`
2. Create a Supabase project, then run `supabase/migrations/0001_schema.sql` and `0002_complete_task.sql` in the SQL Editor.
3. `cp .env.example .env.local` and fill the URL + anon key.
4. `npm run dev` → http://localhost:3000

## Auth providers (Supabase → Authentication → Providers)
- **Email**: enabled by default; keep email confirmation on. Add `http://localhost:3000/**` under URL Configuration.
- **Google**: create an OAuth client in Google Cloud, set its redirect URI to the callback URL shown in Supabase, paste client ID + secret.
- **Apple**: needs a paid Apple Developer account: create a Services ID, a Sign in with Apple key, then paste Services ID + generated secret key in Supabase. Apple secrets expire every 6 months.
- Hide a button by setting `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH` / `NEXT_PUBLIC_ENABLE_APPLE_AUTH` to `false`.

## Status
Done: welcome page, email/Google/Apple auth, password reset, protected routes, dashboard KPIs, task add/complete/delete with server-validated idempotent XP, RLS schema.
Not yet built: calendar, statistics, focus mode, goals/projects, achievements, notifications UI, scheduled reminder Edge Function (needs Resend), tests.
