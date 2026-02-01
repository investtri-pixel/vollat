/*
  # Add Admin Policy to View All Users

  1. Changes
    - Adds policy allowing admins to view all user profiles
    - This enables the admin panel to display all users correctly

  2. Security
    - Only users with 'Admin' role can view all profiles
    - Regular users can still only view their own profile
*/

-- Drop existing view policy to recreate with admin access
DROP POLICY IF EXISTS "View own profile" ON user_profiles;

-- Create new policy that allows users to view their own profile OR admins to view all
CREATE POLICY "Users view own profile, admins view all"
  ON user_profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id 
    OR 
    EXISTS (
      SELECT 1 FROM user_profiles up 
      WHERE up.id = auth.uid() 
      AND up.role = 'Admin'
    )
  );
