-- Stage 2: row-level security, grants, and indexes for tables created so far.
-- Later stages add policies and indexes for their own tables.

create unique index profiles_username_lower_key
  on public.profiles (lower(username))
  where username is not null;

create policy "profiles_are_publicly_readable"
  on public.profiles
  for select
  to anon, authenticated
  using (true);

create policy "users_insert_own_profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "users_update_own_profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Profiles are public, but only the owning user may write profile fields.
revoke insert, update, delete on table public.profiles from anon;
revoke update, delete on table public.profiles from authenticated;

grant select on table public.profiles to anon, authenticated;
grant insert on table public.profiles to authenticated;
grant update (
  display_name,
  username,
  description,
  avatar_url,
  interests,
  onboarding_completed
) on table public.profiles to authenticated;

-- Trigger functions are invoked by the database, never through the API.
revoke execute on function public.handle_new_user() from public;
revoke execute on function public.set_updated_at() from public;
