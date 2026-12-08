# Go-live checklist

- [ ] Domain purchased and added to Vercel + Render
- [ ] Supabase project created in preferred region
- [ ] `database/schema.sql` executed successfully
- [ ] Supabase email auth enabled; URLs configured
- [ ] Supabase JWT signing configured to ES256/RS256
- [ ] First user created and linked to a business via `business_members`
- [ ] GitHub repository created and code pushed
- [ ] Vercel project root set to `frontend`; all 3 public env vars set
- [ ] Render Docker service root set to `backend`; backend env vars set
- [ ] DNS records copied exactly from Vercel/Render dashboards
- [ ] `https://api.growpilot.in/health` returns `{"status":"ok",...}`
- [ ] Login works at `https://app.growpilot.in/login`
- [ ] Lead create/list/status update works
- [ ] Cross-business authorization test passed
- [ ] Backups, monitoring, rate limits and privacy/consent policies reviewed
