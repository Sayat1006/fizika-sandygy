-- Сабақ өткізу режимі: сыныптар мен оқушылар тізімі, сабақ қорытындысы, сілтемемен берілетін үй тапсырмасы.
-- Тек жаңа кестелер мен функциялар; бар деректер өзгермейді.
-- Оқушы туралы тек қысқа аты («Айгүл С.») мен карточка нөмірі сақталады; мұғалім кез келген уақытта өшіре алады.

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  grade int check (grade between 5 and 12),
  students jsonb not null default '[]'::jsonb        -- [{"n": карточка нөмірі, "name": "Айгүл С."}]
    check (jsonb_typeof(students) = 'array' and jsonb_array_length(students) <= 40 and pg_column_size(students) < 16000),
  created_at timestamptz not null default now()
);
create index classes_teacher_idx on public.classes (teacher_id);

create table public.lesson_reports (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  v text not null, n int not null,
  topic text not null default '',
  started_at timestamptz not null,
  ended_at timestamptz not null default now(),
  data jsonb not null check (pg_column_size(data) < 200000)  -- {questions:[…], people:[…]}
);
create index lesson_reports_teacher_idx on public.lesson_reports (teacher_id, ended_at desc);
create index lesson_reports_class_idx on public.lesson_reports (class_id);

create table public.homeworks (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete cascade,
  code text not null unique check (code ~ '^[a-z2-9]{8}$'),
  v text not null, n int not null,
  title text not null default '' check (char_length(title) <= 200),
  note text not null default '' check (char_length(note) <= 1000),
  questions jsonb not null                          -- [{"text","options":[…],"correct"}]
    check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 20 and pg_column_size(questions) < 40000),
  due date not null,
  created_at timestamptz not null default now()
);
create index homeworks_teacher_idx on public.homeworks (teacher_id, created_at desc);
create index homeworks_class_idx on public.homeworks (class_id);

create table public.homework_answers (
  id uuid primary key default gen_random_uuid(),
  homework_id uuid not null references public.homeworks(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  answers jsonb not null check (pg_column_size(answers) < 16000),
  score int not null, total int not null,
  created_at timestamptz not null default now()
);
create unique index homework_answers_name_idx on public.homework_answers (homework_id, lower(name));

alter table public.classes enable row level security;
alter table public.lesson_reports enable row level security;
alter table public.homeworks enable row level security;
alter table public.homework_answers enable row level security;

-- Мұғалім тек өзінікін көреді; сынып сілтемесі де өзінікі болуы керек
create policy classes_own on public.classes for all to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy lesson_reports_own on public.lesson_reports for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (class_id is null or exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid()))));
create policy homeworks_own on public.homeworks for all to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()) and (class_id is null or exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid()))));
create policy homework_answers_read on public.homework_answers for select to authenticated
  using (exists (select 1 from public.homeworks h where h.id = homework_id and h.teacher_id = (select auth.uid())));
create policy homework_answers_delete on public.homework_answers for delete to authenticated
  using (exists (select 1 from public.homeworks h where h.id = homework_id and h.teacher_id = (select auth.uid())));

revoke all on public.classes, public.lesson_reports, public.homeworks, public.homework_answers from anon;
revoke insert, update on public.homework_answers from authenticated;

-- Оқушы: тапсырманы сілтемедегі кодпен ашады (дұрыс жауаптарсыз)
create or replace function public.hw_get(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', h.title, 'note', h.note, 'due', h.due, 'closed', h.due < kz_today(),
    'questions', (select jsonb_agg(q.x - 'correct' order by q.i) from jsonb_array_elements(h.questions) with ordinality q(x, i)))
  from homeworks h where h.code = p_code
$$;

-- Оқушы жауабын бір рет жібереді; сервер тексеріп, ұпайы мен қате сұрақтардың нөмірін қайтарады
create or replace function public.hw_submit(p_code text, p_name text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare h public.homeworks; nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); tot int; ok int; bad jsonb;
begin
  select * into h from homeworks where code = p_code for update;
  if h.id is null then raise exception 'not found'; end if;
  if h.due < kz_today() then raise exception 'closed'; end if;
  if char_length(nm) < 1 or char_length(nm) > 40 then raise exception 'bad name'; end if;
  tot := jsonb_array_length(h.questions);
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' or jsonb_array_length(p_answers) <> tot or pg_column_size(p_answers) >= 16000 then raise exception 'bad answers'; end if;
  if exists (select 1 from homework_answers where homework_id = h.id and lower(name) = lower(nm)) then raise exception 'already'; end if;
  if (select count(*) from homework_answers where homework_id = h.id) >= 120 then raise exception 'full'; end if;
  select count(*) filter (where p_answers->>(i::int - 1) = x->>'correct'),
         coalesce(jsonb_agg(i order by i) filter (where p_answers->>(i::int - 1) is distinct from x->>'correct'), '[]'::jsonb)
    into ok, bad from jsonb_array_elements(h.questions) with ordinality q(x, i);
  insert into homework_answers (homework_id, name, answers, score, total) values (h.id, nm, p_answers, ok, tot);
  return jsonb_build_object('score', ok, 'total', tot, 'wrong', bad);
end $$;

revoke all on function public.hw_get(text) from public;
revoke all on function public.hw_submit(text, text, jsonb) from public;
grant execute on function public.hw_get(text) to anon, authenticated;
grant execute on function public.hw_submit(text, text, jsonb) to anon, authenticated;
