-- Кірмеген келуші is_admin() функциясын шақыра алмайды, сондықтан тегін кезеңді оқу қате беретін. Оған бөлек саясат.
drop policy if exists free_periods_read on public.free_periods;
create policy free_periods_read_anon on public.free_periods for select to anon using (active);
create policy free_periods_read on public.free_periods for select to authenticated using (active or (select public.is_admin()));
