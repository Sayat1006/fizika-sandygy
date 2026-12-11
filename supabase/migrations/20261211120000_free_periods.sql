-- Тегін кезең: әкімші белгілі мерзімге барлық тіркелген мұғалімге материалдарды (және ЖИ-ді) ашады.
-- Нақты жазылым өзгермейді: кезең бітсе, бәрі бұрынғы күйіне өзі қайтады.
create table if not exists public.free_periods (
  id uuid primary key default gen_random_uuid(),
  starts date not null default public.kz_today(),
  ends date not null,
  grades int[] not null default '{7,8,9,10,11}',
  max_files int check (max_files is null or max_files between 0 and 1000), -- кезеңде бір мұғалім жүктей алатын файл (бос — шексіз)
  note text check (note is null or char_length(note) <= 200),
  active boolean not null default true,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends >= starts),
  check (array_length(grades, 1) >= 1 and grades <@ '{7,8,9,10,11}')
);
alter table public.free_periods enable row level security;
create policy free_periods_read on public.free_periods for select to anon, authenticated using (active or (select public.is_admin()));
create policy free_periods_admin_ins on public.free_periods for insert to authenticated with check ((select public.is_admin()));
create policy free_periods_admin_upd on public.free_periods for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy free_periods_admin_del on public.free_periods for delete to authenticated using ((select public.is_admin()));
