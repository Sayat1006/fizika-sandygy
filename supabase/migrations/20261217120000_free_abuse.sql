-- Тегін кезеңді көп аккаунт ашып пайдалануды байқау және тоқтату (api/download.js).

-- 1) Әкімші бұғаттаған аккаунттар: материалды жүктей де, аша да алмайды.
create table if not exists public.blocked_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text check (reason is null or char_length(reason) <= 200),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.blocked_users enable row level security;
create policy blocked_users_own_select on public.blocked_users for select to authenticated using (user_id = (select auth.uid()));
create policy blocked_users_admin_all on public.blocked_users for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- 2) Жүктеу қай IP-ден болғаны: бір желіден бірнеше аккаунт жүктегенін көру үшін.
alter table public.downloads add column if not exists ip text check (ip is null or char_length(ip) <= 64);
create index if not exists downloads_user_created_idx on public.downloads (user_id, created_at desc);
create index if not exists downloads_ip_idx on public.downloads (ip) where ip is not null;

-- 3) Мұғалім өз жүктеу жазбасын өзгерте не өшіре алмауы керек (әйтпесе шекті нөлдеп алады).
revoke update, delete on public.downloads from anon, authenticated;
