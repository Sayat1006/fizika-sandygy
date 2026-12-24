-- 3D зертхана сыныпқа: мұғалім жұмысты береді, оқушы телефонынан тіркелусіз орындайды.
-- Өлшеулер мен жауаптар сол қалпы сақталады, ұпайды мұғалімнің беті есептейді (web/src/shared/labTask.ts).
create table public.lab_tasks (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  code text not null unique check (code ~ '^[a-z2-9]{8}$'),
  exp text not null check (exp ~ '^[a-z0-9-]{2,30}$'),
  due date not null,
  created_at timestamptz not null default now()
);
create index lab_tasks_teacher_idx on public.lab_tasks (teacher_id, created_at desc);
create index lab_tasks_class_idx on public.lab_tasks (class_id);

create table public.lab_works (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.lab_tasks(id) on delete cascade,
  secret uuid not null default gen_random_uuid(),
  num int not null,                          -- нұсқа: тізімдегі нөмірі, тізімсіз оқушыға 101-ден бастап
  name text not null check (char_length(name) between 1 and 40),
  step int not null default 0 check (step between 0 and 3),   -- 0 болжам, 1 өлшеу, 2 жауап, 3 тапсырды
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) < 8000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (task_id, num)
);

alter table public.lab_tasks enable row level security;
alter table public.lab_works enable row level security;
revoke all on public.lab_tasks, public.lab_works from anon, authenticated;
grant select, delete on public.lab_tasks to authenticated;
grant select (id, task_id, num, name, step, state, created_at, updated_at), delete on public.lab_works to authenticated;
create policy lab_tasks_read on public.lab_tasks for select to authenticated using (teacher_id = (select auth.uid()));
create policy lab_tasks_delete on public.lab_tasks for delete to authenticated using (teacher_id = (select auth.uid()));
create policy lab_works_read on public.lab_works for select to authenticated
  using (exists (select 1 from public.lab_tasks t where t.id = task_id and t.teacher_id = (select auth.uid())));
create policy lab_works_delete on public.lab_works for delete to authenticated
  using (exists (select 1 from public.lab_tasks t where t.id = task_id and t.teacher_id = (select auth.uid())));

create or replace function public.lab_assign(p_class uuid, p_exp text, p_due date)
returns text language plpgsql volatile security definer set search_path = public as $$
declare me uuid := auth.uid(); v_code text;
begin
  if me is null then raise exception 'auth'; end if;
  if p_class is not null and not exists (select 1 from classes where id = p_class and teacher_id = me) then raise exception 'class'; end if;
  if p_due is null or p_due < kz_today() or p_due > kz_today() + 60 then raise exception 'due'; end if;
  if (select count(*) from lab_tasks where teacher_id = me and created_at > now() - interval '1 day') >= 40 then raise exception 'limit'; end if;
  loop
    select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + (get_byte(b, i) % 31), 1), '') into v_code from (select extensions.gen_random_bytes(8) b) r, generate_series(0, 7) i;
    exit when not exists (select 1 from lab_tasks where code = v_code);
  end loop;
  insert into lab_tasks (teacher_id, class_id, code, exp, due) values (me, p_class, v_code, p_exp, p_due);
  return v_code;
end $$;

-- Оқушыға: тәжірибе мен сынып тізімі (мерзімі өткен соң тізім берілмейді)
create or replace function public.lab_get(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('exp', t.exp, 'due', t.due, 'closed', t.due < kz_today(),
    'names', case when t.due < kz_today() then '[]'::jsonb else coalesce((
      select jsonb_agg(jsonb_build_object('n', (s->>'n')::int, 'name', s->>'name', 'taken', exists (select 1 from lab_works w where w.task_id = t.id and w.num = (s->>'n')::int)) order by (s->>'n')::int)
      from classes c, jsonb_array_elements(c.students) s where c.id = t.class_id), '[]'::jsonb) end)
  from lab_tasks t where t.code = p_code
$$;

create or replace function public.lab_join(p_code text, p_num int, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare t public.lab_tasks; w public.lab_works; nm text; k int;
begin
  select * into t from lab_tasks where code = p_code for update;
  if t.id is null then raise exception 'not found'; end if;
  if t.due < kz_today() then raise exception 'closed'; end if;
  if (select count(*) from lab_works where task_id = t.id) >= 60 then raise exception 'full'; end if;
  if p_num is not null then
    select s->>'name' into nm from classes c, jsonb_array_elements(c.students) s where c.id = t.class_id and (s->>'n')::int = p_num limit 1;
    if nm is null then raise exception 'bad name'; end if;
    if exists (select 1 from lab_works where task_id = t.id and num = p_num) then raise exception 'taken'; end if;
    k := p_num;
  else
    nm := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
    if char_length(nm) not between 1 and 40 then raise exception 'bad name'; end if;
    select greatest(100, coalesce(max(num), 0)) + 1 into k from lab_works where task_id = t.id;
  end if;
  insert into lab_works (task_id, num, name) values (t.id, k, left(nm, 40)) returning * into w;
  return jsonb_build_object('id', w.id, 'secret', w.secret, 'num', w.num, 'name', w.name);
end $$;

-- Барысын сақтау. Қайтарады: ok, gone (мұғалім өшірген), closed, done (тапсырылған жұмыс өзгермейді)
create or replace function public.lab_save(p_id uuid, p_secret uuid, p_step int, p_state jsonb)
returns text language plpgsql volatile security definer set search_path = public as $$
declare w public.lab_works;
begin
  select * into w from lab_works where id = p_id and secret = p_secret for update;
  if w.id is null then return 'gone'; end if;
  if w.step = 3 then return 'done'; end if;
  if (select due from lab_tasks where id = w.task_id) < kz_today() then return 'closed'; end if;
  if p_step is null or p_step not between 0 and 3 or p_state is null or jsonb_typeof(p_state) <> 'object' or pg_column_size(p_state) > 6000 then raise exception 'bad state'; end if;
  update lab_works set step = p_step, state = p_state, updated_at = now() where id = w.id;
  return 'ok';
end $$;

revoke all on function public.lab_assign(uuid, text, date), public.lab_get(text), public.lab_join(text, int, text), public.lab_save(uuid, uuid, int, jsonb) from public, anon, authenticated;
grant execute on function public.lab_get(text), public.lab_join(text, int, text), public.lab_save(uuid, uuid, int, jsonb) to anon, authenticated;
grant execute on function public.lab_assign(uuid, text, date) to authenticated;
