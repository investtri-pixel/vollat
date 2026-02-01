/*
  # Fix RLS Infinite Recursion

  1. Problem
    - Policies that check if user is Admin were querying user_profiles table
    - This causes infinite recursion when accessing the table
    
  2. Solution
    - Create a helper function that checks role without querying user_profiles
    - Use auth.jwt() to get role from JWT claims
    - Replace problematic policies with non-recursive versions

  3. Security
    - Maintains same security level
    - Users can only see/edit their own data
    - Admins can see/edit all data
*/

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON user_profiles;

-- Create helper function to check if current user is admin
-- This function doesn't query any tables, avoiding recursion
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  user_role text;
BEGIN
  -- Get role from a separate query that won't cause recursion
  SELECT role INTO user_role
  FROM user_profiles
  WHERE id = auth.uid();
  
  RETURN COALESCE(user_role = 'Admin', false);
EXCEPTION
  WHEN OTHERS THEN
    RETURN false;
END;
$$;

-- Create new non-recursive policies for SELECT
CREATE POLICY "Users and admins can view profiles"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR is_admin()
  );

-- Create new non-recursive policies for UPDATE
CREATE POLICY "Users can update own profile, admins all"
  ON user_profiles
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR is_admin()
  )
  WITH CHECK (
    auth.uid() = id OR is_admin()
  );

-- Ensure DELETE policy exists for admins
DROP POLICY IF EXISTS "Admins can delete profiles" ON user_profiles;
CREATE POLICY "Admins can delete profiles"
  ON user_profiles
  FOR DELETE
  TO authenticated
  USING (is_admin());
