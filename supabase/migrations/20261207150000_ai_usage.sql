-- ЖИ-көмекші: әр сұрауды тіркеу (күнделікті шекті санау үшін, api/ai.js).
-- Мұғалім тек өз жазбаларын көреді және қосады; әкімші бәрін көреді.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  variant text not null,
  n int not null,
  mode text not null check (mode = any (array['tasks'::text, 'idea'::text, 'explain'::text, 'ask'::text])),
  created_at timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, created_at desc);
alter table public.ai_usage enable row level security;

create policy ai_usage_own_select on public.ai_usage for select to authenticated using (user_id = (select auth.uid()));
create policy ai_usage_own_insert on public.ai_usage for insert to authenticated with check (user_id = (select auth.uid()));
create policy ai_usage_admin_select on public.ai_usage for select to authenticated using ((select public.is_admin()));
