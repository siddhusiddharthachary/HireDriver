-- Register normally first, then replace the email and run this query.
update public.profiles
set role = 'admin', approval_status = 'approved', is_available = false
where id = (
  select id from auth.users
  where lower(email) = lower('YOUR_ADMIN_EMAIL@example.com')
);

select u.email, p.full_name, p.role, p.approval_status
from public.profiles p
join auth.users u on u.id = p.id
where lower(u.email) = lower('YOUR_ADMIN_EMAIL@example.com');
