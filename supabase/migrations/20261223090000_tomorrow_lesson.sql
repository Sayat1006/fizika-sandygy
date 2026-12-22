-- «Ертеңгі сабақ»: мұғалімнің сабақ күндері, кешкі Telegram хабарламасы, тақтаның ашылуы, қайта келу есебі.

-- 1) Сабақ күндері: {"8":[1,3]} — нұсқа → апта күндері (1 = дүйсенбі … 6 = сенбі)
alter table public.profiles add column if not exists days jsonb not null default '{}'::jsonb
  check (jsonb_typeof(days) = 'object' and pg_column_size(days) < 2000);
grant update (days) on public.profiles to authenticated;

-- 2) Кешкі хабарлама күніне бір рет қана кетеді (тек сервер жазады)
create table if not exists public.tg_daily_log (
  day date primary key,
  sent integer not null default 0,
  sent_at timestamptz not null default now()
);
alter table public.tg_daily_log enable row level security;

-- 3) Тақта қай сабақпен ашылды (мұғалім, сабақ, күн)
create table if not exists public.board_opens (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  v text not null check (char_length(v) <= 12),
  n integer not null check (n between 1 and 200),
  day date not null default public.kz_today(),
  primary key (user_id, day, v, n)
);
alter table public.board_opens enable row level security;
create policy board_opens_own_insert on public.board_opens for insert to authenticated
  with check (user_id = (select auth.uid()) and day = public.kz_today());
revoke all on public.board_opens from anon, authenticated;
grant insert on public.board_opens to authenticated;

-- 4) Әкімшіге: мұғалімдер қайта келіп жүр ме (жүктеу немесе тақта ашу бойынша)
create or replace function public.admin_usage(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; d0 date := public.kz_today() - greatest(1, least(coalesce(p_days, 7), 90)) + 1;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  with t as (select id, days, tg_chat_id from public.profiles where not is_admin),
  a as (
    select user_id, (created_at at time zone 'Asia/Almaty')::date as d from public.downloads
    union select user_id, day from public.board_opens
  ),
  u as (select a.user_id, count(*) filter (where a.d >= d0) as cur, min(a.d) as first from a join t on t.id = a.user_id group by 1)
  select jsonb_build_object(
    'active', (select count(*) from u where cur > 0),
    'returned', (select count(*) from u where cur > 0 and (first < d0 or cur > 1)),
    'board', (select count(distinct b.user_id) from public.board_opens b join t on t.id = b.user_id where b.day >= d0),
    'days_set', (select count(*) from t where days <> '{}'::jsonb),
    'telegram', (select count(*) from t where tg_chat_id is not null)
  ) into r;
  return r;
end $$;
revoke all on function public.admin_usage(integer) from public, anon;
grant execute on function public.admin_usage(integer) to authenticated;

-- 5) Күн сайын 19:00-де (Алматы)
select cron.schedule('fs-tomorrow', '0 14 * * *', $cron$
  select net.http_post(url := 'https://rumnyvcgpswdxjheaeif.supabase.co/functions/v1/telegram',
    body := '{"type":"tomorrow"}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb);
$cron$);
