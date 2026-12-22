-- Күдікті тіркелушілер. Supabase → SQL Editor-де іске қосыңыз: тек оқиды, ештеңе өзгертпейді.
-- 20261217120000_free_abuse.sql көшіруінен кейін жұмыс істейді (downloads.ip бағаны керек).

-- 1) Соңғы 14 күнде тіркеліп, алғашқы тәулікте 30-дан көп файл жүктегендер.
--    minutes_to_last — тіркелгеннен соңғы жүктеуге дейінгі минут; accounts_same_ip — сол IP-ден жүктеген аккаунт саны.
with nu as (
  select u.id, u.email, u.phone, u.created_at, u.email_confirmed_at, p.full_name
  from auth.users u left join public.profiles p on p.id = u.id
  where u.created_at > now() - interval '14 days'
), dl as (
  select d.user_id, count(*) as files_24h, max(d.created_at) as last_dl,
         array_agg(distinct d.ip) filter (where d.ip is not null) as ips
  from public.downloads d join nu on nu.id = d.user_id
  where d.created_at < nu.created_at + interval '24 hours'
  group by d.user_id
)
select nu.created_at::timestamp(0) as signed_up, nu.full_name, nu.email, nu.phone,
       nu.email_confirmed_at is not null as email_confirmed,
       dl.files_24h, round(extract(epoch from dl.last_dl - nu.created_at) / 60) as minutes_to_last,
       dl.ips,
       (select count(distinct d2.user_id) from public.downloads d2 where d2.ip = any (dl.ips)) as accounts_same_ip
from nu join dl on dl.user_id = nu.id
where dl.files_24h >= 30
order by nu.created_at desc;

-- 2) Бір IP-ден жүктеген бірнеше аккаунт (соңғы 30 күн).
select d.ip, count(distinct d.user_id) as accounts, count(*) as files,
       array_agg(distinct u.email) as emails
from public.downloads d join auth.users u on u.id = d.user_id
where d.ip is not null and d.created_at > now() - interval '30 days'
group by d.ip having count(distinct d.user_id) >= 2
order by accounts desc;

-- 3) Бұғаттау (қажет болса, email-дерді өзгертіп, бөлек іске қосыңыз):
-- insert into public.blocked_users (user_id, reason)
-- select id, 'тегін кезеңде көп аккаунт' from auth.users where email in ('...', '...')
-- on conflict do nothing;
-- Бұғатты алу: delete from public.blocked_users where user_id = (select id from auth.users where email = '...');
