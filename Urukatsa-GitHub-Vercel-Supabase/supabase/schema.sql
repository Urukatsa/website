-- Urukatsa database, authorization and storage setup
-- Run once in a new Supabase project's SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  country text not null,
  email text not null,
  pseudonym text not null unique check (char_length(pseudonym) between 2 and 24),
  role text not null default 'member' check (role in ('member', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.titles (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  uploader_pseudonym text not null,
  slug text not null unique,
  title text not null check (char_length(title) between 1 and 90),
  media_type text not null check (media_type in ('comic', 'video')),
  category text not null check (category in ('Action', 'Adventure', 'Historical', 'Time travel', 'Thriller', 'Romance', 'Philosophical', 'Science fiction')),
  description text not null check (
    char_length(description) between 1 and 1000
    and cardinality(regexp_split_to_array(trim(description), E'\\s+')) <= 100
  ),
  poster_url text not null,
  poster_path text not null,
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  title_id uuid not null references public.titles(id) on delete cascade,
  episode_number integer not null check (episode_number > 0),
  title text not null check (char_length(title) between 1 and 120),
  asset_url text not null,
  asset_path text not null,
  thumbnail_url text,
  duration text,
  created_at timestamptz not null default now(),
  unique (title_id, episode_number)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  title_id uuid not null references public.titles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  pseudonym text not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists titles_type_category_idx on public.titles(media_type, category);
create index if not exists titles_created_at_idx on public.titles(created_at desc);
create index if not exists episodes_title_number_idx on public.episodes(title_id, episode_number);
create index if not exists comments_title_created_idx on public.comments(title_id, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, country, email, pseudonym)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Member'),
    coalesce(nullif(new.raw_user_meta_data ->> 'country', ''), 'Not specified'),
    new.email,
    upper(coalesce(nullif(new.raw_user_meta_data ->> 'pseudonym', ''), 'MEMBER-' || left(new.id::text, 6)))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.titles enable row level security;
alter table public.episodes enable row level security;
alter table public.comments enable row level security;

create policy "Members read their private profile"
on public.profiles for select
using (id = auth.uid() or public.is_admin());

create policy "Members update their own profile"
on public.profiles for update
using (id = auth.uid())
with check (id = auth.uid() and role = 'member');

create policy "Published titles are public"
on public.titles for select
using (status = 'published' or uploader_id = auth.uid() or public.is_admin());

create policy "Members create their own titles"
on public.titles for insert to authenticated
with check (uploader_id = auth.uid());

create policy "Uploaders update their titles"
on public.titles for update to authenticated
using (uploader_id = auth.uid() or public.is_admin())
with check (uploader_id = auth.uid() or public.is_admin());

create policy "Uploaders and admin delete titles"
on public.titles for delete to authenticated
using (uploader_id = auth.uid() or public.is_admin());

create policy "Published episodes are public"
on public.episodes for select
using (exists (select 1 from public.titles where titles.id = title_id and titles.status = 'published'));

create policy "Uploaders create episodes"
on public.episodes for insert to authenticated
with check (exists (select 1 from public.titles where titles.id = title_id and (titles.uploader_id = auth.uid() or public.is_admin())));

create policy "Uploaders update episodes"
on public.episodes for update to authenticated
using (exists (select 1 from public.titles where titles.id = title_id and (titles.uploader_id = auth.uid() or public.is_admin())))
with check (exists (select 1 from public.titles where titles.id = title_id and (titles.uploader_id = auth.uid() or public.is_admin())));

create policy "Uploaders delete episodes"
on public.episodes for delete to authenticated
using (exists (select 1 from public.titles where titles.id = title_id and (titles.uploader_id = auth.uid() or public.is_admin())));

create policy "Comments on published titles are public"
on public.comments for select
using (exists (select 1 from public.titles where titles.id = title_id and titles.status = 'published'));

create policy "Members comment as themselves"
on public.comments for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (select 1 from public.titles where titles.id = title_id and titles.status = 'published')
);

create policy "Authors and admin delete comments"
on public.comments for delete to authenticated
using (
  user_id = auth.uid()
  or public.is_admin()
  or exists (select 1 from public.titles where titles.id = title_id and titles.uploader_id = auth.uid())
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 524288000, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Public poster viewing"
on storage.objects for select
using (bucket_id = 'posters');

create policy "Members upload own posters"
on storage.objects for insert to authenticated
with check (bucket_id = 'posters' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Owners and admin update posters"
on storage.objects for update to authenticated
using (bucket_id = 'posters' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))
with check (bucket_id = 'posters' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "Owners and admin delete posters"
on storage.objects for delete to authenticated
using (bucket_id = 'posters' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "Public media viewing"
on storage.objects for select
using (bucket_id = 'media');

create policy "Members upload own media"
on storage.objects for insert to authenticated
with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Owners and admin update media"
on storage.objects for update to authenticated
using (bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))
with check (bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "Owners and admin delete media"
on storage.objects for delete to authenticated
using (bucket_id = 'media' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
