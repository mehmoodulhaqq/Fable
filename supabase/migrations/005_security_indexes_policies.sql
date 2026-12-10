
-- Stage 2: Row-level security, grants, and indexes.
-- Later stages add policies and indexes for their own tables.

-- =====================================================
-- 1. Case-insensitive unique usernames
-- =====================================================

CREATE UNIQUE INDEX profiles_username_lower_key
  ON public.profiles (LOWER(username))
  WHERE username IS NOT NULL;


-- =====================================================
-- 2. Public profile view
-- Exposes only safe public profile fields.
-- =====================================================

CREATE OR REPLACE VIEW public.profiles_public
WITH (security_barrier = true)
AS
SELECT
  id,
  display_name,
  username,
  avatar_url,
  description
FROM public.profiles;


-- =====================================================
-- 3. Profile RLS policies
-- =====================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own complete profile.
CREATE POLICY "users_select_own_profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- Users can insert only their own profile.
CREATE POLICY "users_insert_own_profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

-- Users can update only their own profile.
CREATE POLICY "users_update_own_profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);


-- =====================================================
-- 4. Permissions
-- =====================================================

-- Anonymous visitors cannot query the base profiles table.
REVOKE ALL ON TABLE public.profiles FROM anon;

-- Authenticated users can access their own profile.
GRANT SELECT ON TABLE public.profiles TO authenticated;

GRANT INSERT ON TABLE public.profiles TO authenticated;

GRANT UPDATE (
  display_name,
  username,
  description,
  avatar_url
) ON TABLE public.profiles TO authenticated;

-- Public visitors can read only the columns exposed by the view.
GRANT SELECT ON TABLE public.profiles_public TO anon, authenticated;


-- =====================================================
-- 5. Trigger function security
-- =====================================================

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC;
