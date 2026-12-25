-- After creating the intended user in Supabase Auth, replace the email below and run once.
insert into public.admin_profiles (user_id, is_admin)
select id, true
from auth.users
where lower(email) = lower('REPLACE_WITH_ADMIN_EMAIL')
on conflict (user_id) do update set is_admin = true;
