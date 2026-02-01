/*
  # Fix Recursive RLS Policies for Activity Logs and API Settings

  1. Problem
    - Tables have policies that query user_profiles to check admin role
    - This causes infinite recursion errors

  2. Solution
    - Remove policies with subqueries
    - Admin operations via Edge Functions with service role key

  3. Security
    - Users can only access their own data
    - Admin operations use backend with service role
*/

-- Fix activity_logs policies
DROP POLICY IF EXISTS "Admins can view all logs" ON activity_logs;

CREATE POLICY "Users can view own logs"
  ON activity_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Fix api_settings policies
DROP POLICY IF EXISTS "Admins can manage API settings" ON api_settings;

-- Admin access to api_settings only via Edge Functions with service role
-- No direct RLS policy for regular users
