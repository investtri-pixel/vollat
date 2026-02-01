/*
  # Simplify RLS Policies - Remove Admin Checks

  1. Problem
    - Any policy that queries user_profiles to check if user is admin causes infinite recursion
    - The is_admin() function still queries the same table

  2. Solution
    - Remove all policies that check for admin role
    - Keep only simple policies that check auth.uid() = id
    - Admin functionality will be handled at the application level
    - For admin operations, use service role key on backend

  3. Security
    - Users can only access their own data via RLS
    - Admin operations must go through backend Edge Functions with proper auth
*/

-- Drop all policies on user_profiles
DROP POLICY IF EXISTS "Users and admins can view profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile, admins all" ON user_profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own last_seen" ON user_profiles;
DROP POLICY IF EXISTS "Allow user profile creation" ON user_profiles;

-- Drop the problematic function
DROP FUNCTION IF EXISTS is_admin();

-- Create simple, non-recursive policies

-- SELECT: Users can view their own profile
CREATE POLICY "View own profile"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- INSERT: Allow profile creation (for triggers and signup)
CREATE POLICY "Allow profile creation"
  ON user_profiles
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- UPDATE: Users can update their own profile
CREATE POLICY "Update own profile"
  ON user_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- DELETE: No one can delete via RLS (only service role)
-- Admin deletes must go through Edge Functions with service role key

-- Grant basic permissions
GRANT SELECT, UPDATE ON user_profiles TO authenticated;
GRANT INSERT ON user_profiles TO authenticated, anon;
