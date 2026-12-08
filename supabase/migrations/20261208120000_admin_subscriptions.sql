-- Әкімші жазылымды өтінімсіз береді, ұзартады және алып тастайды (/admin → «Мұғалімдер» → «Жазылым»).
-- Екі функция да тек әкімшіге (is_admin()) рұқсат етеді; subscriptions кестесіне тікелей жазу құқығы керек емес.

-- Жазылым беру/ұзарту: таңдалған сыныптарға p_until күніне дейін ақылы жазылым (сынақ белгісі алынады).
create or replace function public.admin_grant_subscription(p_user uuid, p_grades int[], p_until date)
returns int language plpgsql security definer set search_path to 'public' as $$
declare g int; n int := 0;
begin
  if not is_admin() then raise exception 'Тек әкімшіге рұқсат етілген'; end if;
  if p_user is null or p_until is null then raise exception 'Мұғалім мен мерзімді көрсетіңіз'; end if;
  if p_until < kz_today() then raise exception 'Мерзім бүгіннен ерте болмауы керек'; end if;
  if p_grades is null or array_length(p_grades, 1) is null then raise exception 'Кемінде бір сыныпты таңдаңыз'; end if;
  foreach g in array (select array_agg(distinct x) from unnest(p_grades) x) loop
    if g < 7 or g > 11 then raise exception 'Сынып 7–11 аралығында болуы керек'; end if;
    update subscriptions set paid_until = p_until, trial = false, updated_at = now() where user_id = p_user and grade = g;
    if not found then
      insert into subscriptions (user_id, grade, paid_until, trial) values (p_user, g, p_until, false);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Жазылымды алып тастау: таңдалған сыныптардың (null — барлығының) мерзімін кешеге қояды.
-- Жазба өшірілмейді: әкімші тізімінде «мерзімі өткен» болып көрінеді, тарих сақталады.
create or replace function public.admin_revoke_subscription(p_user uuid, p_grades int[] default null)
returns int language plpgsql security definer set search_path to 'public' as $$
declare n int;
begin
  if not is_admin() then raise exception 'Тек әкімшіге рұқсат етілген'; end if;
  update subscriptions set paid_until = kz_today() - 1, updated_at = now()
   where user_id = p_user and paid_until >= kz_today() and (p_grades is null or grade = any (p_grades));
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_grant_subscription(uuid, int[], date) from public, anon;
revoke all on function public.admin_revoke_subscription(uuid, int[]) from public, anon;
grant execute on function public.admin_grant_subscription(uuid, int[], date) to authenticated;
grant execute on function public.admin_revoke_subscription(uuid, int[]) to authenticated;
