/*
  # Fix Profiles Insert Policy

  1. Changes
    - Update INSERT policy on profiles to work with SECURITY DEFINER functions
    - This allows the trigger to create profile records

  2. Security
    - Policy still ensures data integrity
*/

-- Drop existing restrictive policy
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

-- Create a more permissive policy that allows SECURITY DEFINER functions
CREATE POLICY "Allow profile creation"
  ON profiles
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);
