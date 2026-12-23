-- «ҰБТ» бөлімі: сұрақтар банкі, 20 нұсқа, мұғалім сыныбына беретін жұмыс.
-- Сұрақтардың мазмұны мен жауаптары бұл файлда жоқ (репозиторий ашық), олар тек дерекқорда.
-- Оқушы тіркелмейді. Жауап кілті оқушы жауап бергеннен кейін ғана қайтарылады.

create table public.ubt_questions (
  id text primary key,
  topic int not null check (topic between 1 and 25),
  kind text not null check (kind in ('single', 'multi', 'match')),
  level text not null check (level in ('A', 'B', 'C')),
  grp text,                                  -- ортақ мәтіні бар сұрақтар тобы
  data jsonb not null,                       -- {text, options, items?, context?, figure?}
  key int[] not null,
  expl text not null,
  hidden boolean not null default false
);
create index ubt_questions_topic_idx on public.ubt_questions (topic) where not hidden;

create table public.ubt_variants (n int primary key, ids text[] not null);

create table public.ubt_tasks (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  code text not null unique check (code ~ '^[a-z2-9]{8}$'),
  title text not null,
  ids text[] not null check (cardinality(ids) between 1 and 40),
  topics int[] not null,
  due date not null,
  created_at timestamptz not null default now()
);
create index ubt_tasks_teacher_idx on public.ubt_tasks (teacher_id, created_at desc);
create index ubt_tasks_class_idx on public.ubt_tasks (class_id);

create table public.ubt_results (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.ubt_tasks(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  points int[] not null,                     -- әр сұрақтың ұпайы
  maxes int[] not null,
  score int not null, total int not null,
  created_at timestamptz not null default now()
);
create unique index ubt_results_name_idx on public.ubt_results (task_id, lower(name));

alter table public.ubt_questions enable row level security;
alter table public.ubt_variants enable row level security;
alter table public.ubt_tasks enable row level security;
alter table public.ubt_results enable row level security;
-- сұрақтар мен нұсқалар: тікелей ешкімге оқылмайды
revoke all on public.ubt_questions, public.ubt_variants from anon, authenticated;
revoke all on public.ubt_tasks, public.ubt_results from anon, authenticated;
grant select, delete on public.ubt_tasks, public.ubt_results to authenticated;
create policy ubt_tasks_read on public.ubt_tasks for select to authenticated using (teacher_id = (select auth.uid()));
create policy ubt_tasks_delete on public.ubt_tasks for delete to authenticated using (teacher_id = (select auth.uid()));
create policy ubt_results_read on public.ubt_results for select to authenticated
  using (exists (select 1 from public.ubt_tasks t where t.id = task_id and t.teacher_id = (select auth.uid())));
create policy ubt_results_delete on public.ubt_results for delete to authenticated
  using (exists (select 1 from public.ubt_tasks t where t.id = task_id and t.teacher_id = (select auth.uid())));

-- Сұрақтар жауапсыз, берілген ретімен
create or replace function public._ubt_view(p_ids text[])
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(q.data || jsonb_build_object('id', q.id, 'topic', q.topic, 'kind', q.kind, 'level', q.level) order by x.i), '[]'::jsonb)
  from unnest(p_ids) with ordinality x(id, i) join ubt_questions q on q.id = x.id
$$;

-- ҰБТ ұпайы: бір жауапты — 1; сәйкестендіру — 2 (біреуі дұрыс — 1); көп жауапты — 2 (бір қате не кем — 1)
create or replace function public._ubt_points(p_kind text, p_key int[], p_ans jsonb)
returns int language plpgsql immutable set search_path = public as $$
declare a text[]; hits int; errs int;
begin
  if p_ans is null or jsonb_typeof(p_ans) <> 'array' or jsonb_array_length(p_ans) = 0 or jsonb_array_length(p_ans) > 6 then return 0; end if;
  select array_agg(v order by i) into a from jsonb_array_elements_text(p_ans) with ordinality t(v, i);
  if p_kind = 'single' then return case when cardinality(a) = 1 and a[1] = p_key[1]::text then 1 else 0 end; end if;
  if p_kind = 'match' then
    select count(*) into hits from unnest(p_key) with ordinality k(v, i) where a[i::int] = k.v::text;
    return case when hits = cardinality(p_key) then 2 when hits > 0 and hits = cardinality(p_key) - 1 then 1 else 0 end;
  end if;
  select (select count(*) from unnest(p_key) k where not (k::text = any (array_remove(a, null))))
       + (select count(distinct v) from unnest(a) v where v is not null and not (v = any (p_key::text[]))) into errs;
  return case errs when 0 then 2 when 1 then 1 else 0 end;
end $$;

create or replace function public._ubt_grade(p_ids text[], p_answers jsonb)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('points', _ubt_points(q.kind, q.key, p_answers -> (x.i::int - 1)), 'max', case q.kind when 'single' then 1 else 2 end,
    'key', to_jsonb(q.key), 'expl', q.expl) order by x.i), '[]'::jsonb)
  from unnest(p_ids) with ordinality x(id, i) join ubt_questions q on q.id = x.id
$$;

-- Тақырып бойынша 10 сұрақ: алдымен оқушы көрмегендері, оңайынан қиынына қарай
create or replace function public.ubt_topic(p_topic int, p_seen text[] default '{}')
returns jsonb language sql volatile security definer set search_path = public as $$
  with pick as (select id, level from ubt_questions where topic = p_topic and not hidden order by (id = any (coalesce(p_seen[1:200], '{}'))), random() limit 10)
  select _ubt_view(array(select id from pick order by level, random()))
$$;

-- Сынақ нұсқасы: толық (40) немесе әр тақырыптан бір сұрақ (алғашқы 25)
create or replace function public.ubt_variant(p_n int, p_short boolean default false)
returns jsonb language sql stable security definer set search_path = public as $$
  select _ubt_view(case when p_short then ids[1:25] else ids end) from ubt_variants where n = p_n
$$;

-- Тексеру: жауаптарды береді де, ұпайы, кілті мен түсіндірмесін алады
create or replace function public.ubt_check(p_ids text[], p_answers jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if p_ids is null or cardinality(p_ids) not between 1 and 40 or p_answers is null or jsonb_typeof(p_answers) <> 'array'
     or jsonb_array_length(p_answers) <> cardinality(p_ids) or pg_column_size(p_answers) > 8000 then raise exception 'bad answers'; end if;
  return _ubt_grade(p_ids, p_answers);
end $$;

-- Мұғалім: сыныпқа жұмыс беру. p_variant болса — сол нұсқа, әйтпесе p_topics тақырыптарынан p_count сұрақ
create or replace function public.ubt_assign(p_class uuid, p_title text, p_variant int, p_topics int[], p_count int, p_due date)
returns text language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); v_ids text[]; v_code text;
begin
  if me is null then raise exception 'auth'; end if;
  if p_class is not null and not exists (select 1 from classes where id = p_class and teacher_id = me) then raise exception 'class'; end if;
  if p_due is null or p_due < kz_today() or p_due > kz_today() + 60 then raise exception 'due'; end if;
  if (select count(*) from ubt_tasks where teacher_id = me and created_at > now() - interval '1 day') >= 40 then raise exception 'limit'; end if;
  if p_variant is not null then select ids into v_ids from ubt_variants where n = p_variant;
  else
    -- әр тақырыптан тең мөлшерде
    select array_agg(id order by topic, level) into v_ids from (
      select id, topic, level from (select id, topic, level, row_number() over (partition by topic order by random()) rn from ubt_questions where topic = any (p_topics) and not hidden) s
      order by rn, random() limit least(greatest(coalesce(p_count, 10), 5), 40)) z;
  end if;
  if v_ids is null then raise exception 'empty'; end if;
  loop
    select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + (get_byte(b, i) % 31), 1), '') into v_code from (select extensions.gen_random_bytes(8) b) r, generate_series(0, 7) i;
    exit when not exists (select 1 from ubt_tasks where code = v_code);
  end loop;
  insert into ubt_tasks (teacher_id, class_id, code, title, ids, topics, due)
  values (me, p_class, v_code, left(coalesce(nullif(btrim(p_title), ''), 'ҰБТ'), 200), v_ids,
    array(select q.topic from unnest(v_ids) with ordinality x(id, i) join ubt_questions q on q.id = x.id order by x.i), p_due);
  return v_code;
end $$;

create or replace function public.ubt_task_get(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', title, 'due', due, 'closed', due < kz_today(), 'questions', case when due < kz_today() then '[]'::jsonb else _ubt_view(ids) end) from ubt_tasks where code = p_code
$$;

create or replace function public.ubt_task_submit(p_code text, p_name text, p_answers jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare t public.ubt_tasks; nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); g jsonb;
begin
  select * into t from ubt_tasks where code = p_code for update;
  if t.id is null then raise exception 'not found'; end if;
  if t.due < kz_today() then raise exception 'closed'; end if;
  if char_length(nm) not between 1 and 40 then raise exception 'bad name'; end if;
  if exists (select 1 from ubt_results where task_id = t.id and lower(name) = lower(nm)) then raise exception 'already'; end if;
  if (select count(*) from ubt_results where task_id = t.id) >= 120 then raise exception 'full'; end if;
  g := ubt_check(t.ids, p_answers);
  insert into ubt_results (task_id, name, points, maxes, score, total)
  select t.id, nm, array_agg((x->>'points')::int order by i), array_agg((x->>'max')::int order by i), sum((x->>'points')::int), sum((x->>'max')::int) from jsonb_array_elements(g) with ordinality e(x, i);
  return g;
end $$;

revoke all on function public._ubt_view(text[]), public._ubt_points(text, int[], jsonb), public._ubt_grade(text[], jsonb) from public, anon, authenticated;
revoke all on function public.ubt_topic(int, text[]), public.ubt_variant(int, boolean), public.ubt_check(text[], jsonb), public.ubt_task_get(text), public.ubt_task_submit(text, text, jsonb), public.ubt_assign(uuid, text, int, int[], int, date) from public, anon, authenticated;
grant execute on function public.ubt_topic(int, text[]), public.ubt_variant(int, boolean), public.ubt_check(text[], jsonb), public.ubt_task_get(text), public.ubt_task_submit(text, text, jsonb) to anon, authenticated;
grant execute on function public.ubt_assign(uuid, text, int, int[], int, date) to authenticated;
