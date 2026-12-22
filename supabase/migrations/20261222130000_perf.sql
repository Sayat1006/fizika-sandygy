-- RLS: auth.uid() / is_admin() әр жолға емес, сұрауға бір рет есептеледі (рұқсат мағынасы өзгермейді)
alter policy "insert own downloads" on public.downloads with check (user_id = (select auth.uid()));
alter policy "own downloads or admin" on public.downloads using (user_id = (select auth.uid()) or (select public.is_admin()));
alter policy "own requests or admin" on public.payment_requests using (user_id = (select auth.uid()) or (select public.is_admin()));
alter policy "own profile or admin" on public.profiles using (id = (select auth.uid()) or (select public.is_admin()));
alter policy "update own profile" on public.profiles using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy "own subs or admin" on public.subscriptions using (user_id = (select auth.uid()) or (select public.is_admin()));
create index if not exists payment_requests_user_idx on public.payment_requests (user_id);
create index if not exists reviews_user_idx on public.reviews (user_id);
create index if not exists announcement_reads_user_idx on public.announcement_reads (user_id);
