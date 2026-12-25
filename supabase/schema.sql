-- Run this file in Supabase SQL Editor before configuring the dashboard.
create extension if not exists pgcrypto;

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.admin_profiles enable row level security;

create or replace function public.is_site_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admin_profiles where user_id = auth.uid() and is_admin = true); $$;
revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to anon, authenticated;

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  description text not null default '',
  image_url text not null default '',
  benefits jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'paint',
  description text not null default '',
  image_url text not null default '',
  featured boolean not null default false,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  category text not null default 'نصائح',
  excerpt text not null default '',
  content text not null default '',
  image_url text not null default '',
  author text not null default 'فخامة',
  published_at timestamptz,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  quote text not null,
  author text not null,
  rating integer not null default 5 check (rating between 1 and 5),
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 7 and 30),
  service text not null check (char_length(service) between 2 and 120),
  message text not null default '' check (char_length(message) <= 3000),
  status text not null default 'new' check (status in ('new','contacted','in_progress','closed')),
  created_at timestamptz not null default now()
);

create index if not exists services_public_order on public.services (published, sort_order);
create index if not exists projects_public_order on public.projects (published, sort_order);
create index if not exists articles_public_order on public.articles (published, published_at desc);
create index if not exists faqs_public_order on public.faqs (published, sort_order);
create index if not exists contact_requests_status_created on public.contact_requests (status, created_at desc);

alter table public.site_settings enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.articles enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs enable row level security;
alter table public.contact_requests enable row level security;

drop policy if exists "admin reads own profile" on public.admin_profiles;
create policy "admin reads own profile" on public.admin_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "public reads site settings" on public.site_settings;
create policy "public reads site settings" on public.site_settings for select to anon, authenticated using (true);
drop policy if exists "admin manages site settings" on public.site_settings;
create policy "admin manages site settings" on public.site_settings for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

do $$ declare t text; begin
  foreach t in array array['services','projects','articles','testimonials','faqs'] loop
    execute format('drop policy if exists %I on public.%I', 'public reads published ' || t, t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (published = true or public.is_site_admin())', 'public reads published ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'admin manages ' || t, t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin())', 'admin manages ' || t, t);
  end loop;
end $$;

drop policy if exists "public submits contact requests" on public.contact_requests;
create policy "public submits contact requests" on public.contact_requests for insert to anon, authenticated
  with check (char_length(name) between 2 and 100 and char_length(phone) between 7 and 30 and char_length(message) <= 3000);
drop policy if exists "admin reads contact requests" on public.contact_requests;
create policy "admin reads contact requests" on public.contact_requests for select to authenticated using (public.is_site_admin());
drop policy if exists "admin updates contact requests" on public.contact_requests;
create policy "admin updates contact requests" on public.contact_requests for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());
drop policy if exists "admin deletes contact requests" on public.contact_requests;
create policy "admin deletes contact requests" on public.contact_requests for delete to authenticated using (public.is_site_admin());

grant select on public.site_settings, public.services, public.projects, public.articles, public.testimonials, public.faqs to anon, authenticated;
grant insert on public.contact_requests to anon, authenticated;
grant all on public.site_settings, public.services, public.projects, public.articles, public.testimonials, public.faqs, public.contact_requests to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 6291456, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 6291456, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public reads site media" on storage.objects;
create policy "public reads site media" on storage.objects for select using (bucket_id = 'site-media');
drop policy if exists "admins upload site media" on storage.objects;
create policy "admins upload site media" on storage.objects for insert to authenticated with check (bucket_id = 'site-media' and public.is_site_admin());
drop policy if exists "admins update site media" on storage.objects;
create policy "admins update site media" on storage.objects for update to authenticated using (bucket_id = 'site-media' and public.is_site_admin()) with check (bucket_id = 'site-media' and public.is_site_admin());
drop policy if exists "admins delete site media" on storage.objects;
create policy "admins delete site media" on storage.objects for delete to authenticated using (bucket_id = 'site-media' and public.is_site_admin());

insert into public.site_settings (id, settings) values (1, '{"siteName":"دهانات وديكورات فخامة","phone":"+967 737 446 671","whatsapp":"967737446671","emerald":"#164c3c","cream":"#f0d56f","beige":"#f3f0e8"}'::jsonb)
on conflict (id) do nothing;
