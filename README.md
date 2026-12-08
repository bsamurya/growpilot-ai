# GrowPilot AI — GitHub-ready MVP

A first deployable foundation for GrowPilot AI: Next.js marketing site + Supabase login + multi-business lead dashboard + FastAPI API. This is an MVP foundation, **not a finished commercial SaaS**. WhatsApp, voice calling, Google Business Profile, subscriptions, onboarding automation, audit logs, monitoring and compliance workflows are later milestones.

## Architecture
- Frontend: Next.js 14 / React / TypeScript → Vercel
- Auth + PostgreSQL: Supabase
- API: FastAPI + SQLAlchemy + Supabase JWT verification → Render
- AI draft endpoint: OpenAI API (server-side only)

## 1. Accounts and services
Create accounts in GitHub, Vercel, Supabase and Render. Create a Supabase project (Mumbai region if available for your project). Keep API secrets only in provider dashboards; never commit `.env` files or paste secrets into chat.

## 2. Create the database
1. Open Supabase → SQL Editor.
2. Run all of `database/schema.sql`.
3. In Supabase Auth settings, enable Email provider. For production, set the Site URL to `https://app.growpilot.in` and add redirect URLs for `https://app.growpilot.in/**` and your local development URL.
4. Configure an asymmetric JWT signing key (ES256 or RS256) in Supabase Auth signing-key settings. The API verifies Supabase JWTs through the project's JWKS endpoint. If your project is still using a legacy HS256 signing secret, this implementation will reject tokens; migrate signing keys according to Supabase's current instructions before using the API.

## 3. Create the first user and business
For the MVP, create the first customer/admin user in Supabase → Authentication → Users (invite/create user). Copy that user's UUID. In SQL Editor run this, replacing the sample values:

```sql
insert into public.businesses (name, industry)
values ('Demo Salon', 'Salon') returning id;
```

Copy the returned business UUID, then run:

```sql
insert into public.business_members (business_id, user_id, role)
values ('BUSINESS_UUID_HERE', 'AUTH_USER_UUID_HERE', 'owner');
```

The user can now sign in at `/login`. Repeat membership insertion for additional business accounts. Do not expose a public business-creation endpoint until signup abuse controls and onboarding checks are added.

## 4. Push to GitHub (Windows PowerShell)
Install Git and Node.js 20+. Extract this ZIP, open PowerShell in the extracted `GrowPilot_AI_GitHub_Ready` folder, then run:

```powershell
git init
git add .
git commit -m "Initial GrowPilot AI MVP"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/growpilot-ai.git
git push -u origin main
```

Create the empty GitHub repository first. Replace the remote URL with your own repository URL.

## 5. Deploy frontend to Vercel
1. In Vercel, Add New → Project → import `growpilot-ai` from GitHub.
2. Set **Root Directory** to `frontend`.
3. Add environment variables for Production, Preview and Development as appropriate:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or Supabase publishable key)
   - `NEXT_PUBLIC_API_URL` = `https://api.growpilot.in`
4. Deploy. Add `growpilot.in`, `www.growpilot.in`, and `app.growpilot.in` in Vercel Domains if you want marketing site and app subdomain on the same project. Configure DNS using the exact records Vercel displays for your project.

## 6. Deploy API to Render
1. Create a Render Web Service from the same GitHub repository.
2. Runtime: Docker; Root Directory: `backend`; health check: `/health`.
3. Add environment variables:
   - `DATABASE_URL` = Supabase Postgres connection string (use the provider-recommended connection method; enable SSL)
   - `SUPABASE_URL` = `https://YOUR_PROJECT.supabase.co`
   - `CORS_ORIGINS` = `https://growpilot.in,https://www.growpilot.in,https://app.growpilot.in`
   - `OPENAI_API_KEY` = your secret key (optional until AI draft feature is used)
   - `OPENAI_MODEL` = `gpt-4.1-mini`
4. Deploy, then add `api.growpilot.in` as a custom domain in Render. Add the exact DNS record Render provides at your domain registrar.
5. Set Vercel's `NEXT_PUBLIC_API_URL` to `https://api.growpilot.in` and redeploy frontend.

## 7. Domain DNS
Buy the domain from a registrar. Add domains in Vercel and Render first, then copy their exact DNS records into the registrar's DNS panel. Typical arrangement:
- `growpilot.in` and `www.growpilot.in` → Vercel marketing site
- `app.growpilot.in` → Vercel app (can share the same Vercel project)
- `api.growpilot.in` → Render API

Do not guess A/CNAME values. Use the exact values shown by Vercel/Render. Keep MX/TXT records intact if you use domain email. DNS propagation can take time.

## 8. Local frontend development
In `frontend`, create `.env.local` using `.env.local.example`, fill in the Supabase URL and publishable/anon key, then:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. For API testing, run the backend with Python 3.11+ and environment variables, or deploy it to Render and point `NEXT_PUBLIC_API_URL` to its URL. Local API requires a real Supabase project and asymmetric signing key setup.

## Security gates before real customer data
- Keep Supabase service-role keys, database passwords, OpenAI keys and provider secrets server-side only.
- Never trust a business ID by itself: API verifies JWT and checks `business_members` on every business-scoped request.
- Use a restricted database role for the API; avoid using a broad owner/superuser role in production. Review Supabase connection pooling and grants before launch.
- Test cross-business access (a user from Business A must not read/update Business B data).
- Configure rate limiting, structured logs, backups/PITR, alerting, audit events, retention/deletion processes and incident response.
- Add privacy policy, terms, customer consent, opt-out and calling-hour controls before any WhatsApp/voice outreach.
- Configure Meta webhooks with signature verification and idempotency; use approved templates and opt-in. Add Exotel call recording/consent controls and applicable DND/telemarketing compliance.
- Run dependency/security scans and independent review before onboarding paying customers.

## Current MVP scope
Working foundation: public landing page, email/password sign-in, business membership selection, tenant-scoped lead list/create/status update, JWT-protected API, OpenAI reply-draft endpoint (optional).
Not included yet: public signup/onboarding, role management UI, WhatsApp, voice calling, Google Business Profile OAuth, Razorpay subscriptions, background jobs, full admin console, production monitoring and legal/compliance implementation.
