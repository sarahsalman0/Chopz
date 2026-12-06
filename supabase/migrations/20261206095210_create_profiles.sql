-- Profiles: one row per signed-up user, filled in during onboarding.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  cutting_mode text check (cutting_mode in ('self', 'someone_else')),
  experience_level text check (experience_level in ('beginner', 'intermediate', 'experienced')),
  hair_texture text check (hair_texture in ('straight', 'wavy', 'curly', 'coily')),
  hair_density text check (hair_density in ('fine', 'medium', 'thick')),
  hair_length_cm int check (hair_length_cm >= 0),
  target_style text,
  tools jsonb not null default '[]'::jsonb check (jsonb_typeof(tools) = 'array'),
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row level security: each user can read and change only their own profile.
alter table public.profiles enable row level security;

grant select, insert, update on public.profiles to authenticated;

create policy "own profile read" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "own profile insert" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "own profile update" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Keep updated_at current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create an empty profile whenever someone signs up.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
