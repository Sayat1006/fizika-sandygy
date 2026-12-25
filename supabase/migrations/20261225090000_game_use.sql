-- Ойындар: мұғалім сабағына қосқаны және ойынның қолданылу есебі. Оқушы туралы дерек жазылмайды.

-- 1) «Сабаққа қосу»: осы сабақтың тақтасында ойын өз уақытында ұсынылады (үйде қосса, мектептегі тақтада да көрінеді)
create table if not exists public.game_picks (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  v text not null check (char_length(v) <= 12),
  n integer not null check (n between 1 and 200),
  created_at timestamptz not null default now(),
  primary key (user_id, v, n)
);
alter table public.game_picks enable row level security;
create policy game_picks_own_select on public.game_picks for select to authenticated using (user_id = (select auth.uid()));
create policy game_picks_own_insert on public.game_picks for insert to authenticated with check (user_id = (select auth.uid()));
create policy game_picks_own_delete on public.game_picks for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.game_picks from anon, authenticated;
grant select, insert, delete on public.game_picks to authenticated;

-- 2) Не істелді: offer — терезе көрсетілді, demo — көрсетілімді көрді, home — өзі ойнады, start — сыныппен бастады, finish — соңына жетті
create table if not exists public.game_log (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9]{2,20}$'),
  kind text not null check (kind in ('offer', 'demo', 'home', 'start', 'finish')),
  v text not null default '' check (char_length(v) <= 12),
  n integer not null default 0 check (n between 0 and 200),
  src text not null default '' check (src in ('', 'file', 'offer', 'cabinet', 'board')),
  phones smallint not null default 0 check (phones between 0 and 200),
  day date not null default public.kz_today(),
  primary key (user_id, day, game, kind, v, n)
);
alter table public.game_log enable row level security;
create policy game_log_own_insert on public.game_log for insert to authenticated
  with check (user_id = (select auth.uid()) and day = public.kz_today());
revoke all on public.game_log from anon, authenticated;
grant insert on public.game_log to authenticated;

-- 3) Әкімшіге: әр қадамда неше мұғалім болды
create or replace function public.admin_games(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; d0 date := public.kz_today() - greatest(1, least(coalesce(p_days, 7), 90)) + 1;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  with g as (select l.* from public.game_log l join public.profiles p on p.id = l.user_id where not p.is_admin and l.day >= d0)
  select jsonb_build_object(
    'offer', count(distinct user_id) filter (where kind = 'offer'),
    'demo', count(distinct user_id) filter (where kind in ('demo', 'home')),
    'picked', (select count(distinct k.user_id) from public.game_picks k join public.profiles p on p.id = k.user_id where not p.is_admin and (k.created_at at time zone 'Asia/Almaty')::date >= d0),
    'start', count(distinct user_id) filter (where kind = 'start'),
    'finish', count(distinct user_id) filter (where kind = 'finish'),
    'phones', coalesce(sum(phones) filter (where kind = 'finish'), 0),
    'top', coalesce((select jsonb_agg(jsonb_build_object('game', t.game, 'n', t.c) order by t.c desc, t.game) from (select game, count(distinct user_id) c from g where kind = 'start' group by 1 order by 2 desc, 1 limit 3) t), '[]'::jsonb)
  ) into r from g;
  return r;
end $$;
revoke all on function public.admin_games(integer) from public, anon;
grant execute on function public.admin_games(integer) to authenticated;
