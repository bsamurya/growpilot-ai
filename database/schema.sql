create extension if not exists pgcrypto;
create table if not exists public.businesses (
 id uuid primary key default gen_random_uuid(), name text not null, industry text,
 created_at timestamptz not null default now()
);
create table if not exists public.business_members (
 business_id uuid not null references public.businesses(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check (role in ('owner','admin','staff')),
 primary key (business_id,user_id)
);
create table if not exists public.leads (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
 name text not null, phone text, email text, source text default 'Website',
 status text not null default 'New' check (status in ('New','Interested','Follow-up','Converted','Lost')),
 notes text, created_at timestamptz not null default now()
);
create index if not exists leads_business_created_idx on public.leads(business_id,created_at desc);
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.leads enable row level security;
drop policy if exists business_members_read_self on public.business_members;
create policy business_members_read_self on public.business_members for select to authenticated using (user_id=auth.uid());
drop policy if exists businesses_read_member on public.businesses;
create policy businesses_read_member on public.businesses for select to authenticated using
 (exists(select 1 from public.business_members m where m.business_id=businesses.id and m.user_id=auth.uid()));
drop policy if exists leads_read_member on public.leads;
create policy leads_read_member on public.leads for select to authenticated using
 (exists(select 1 from public.business_members m where m.business_id=leads.business_id and m.user_id=auth.uid()));
drop policy if exists leads_insert_member on public.leads;
create policy leads_insert_member on public.leads for insert to authenticated with check
 (exists(select 1 from public.business_members m where m.business_id=leads.business_id and m.user_id=auth.uid()));
drop policy if exists leads_update_member on public.leads;
create policy leads_update_member on public.leads for update to authenticated using
 (exists(select 1 from public.business_members m where m.business_id=leads.business_id and m.user_id=auth.uid()))
 with check (exists(select 1 from public.business_members m where m.business_id=leads.business_id and m.user_id=auth.uid()));
