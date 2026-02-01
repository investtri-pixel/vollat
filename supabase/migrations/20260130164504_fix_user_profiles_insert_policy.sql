/*
  # Fix User Profile Creation

  1. Changes
    - Add INSERT policy to allow authenticated users to create their own profile
    - This fixes the "Database error saving new user" issue

  2. Security
    - Users can only insert their own profile (id must match auth.uid())
*/

CREATE POLICY "Users can insert own profile"
  ON user_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
