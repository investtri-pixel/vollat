/*
  # Fix Remaining Recursive RLS Policies

  1. Problem
    - Tables custom_news and user_sessions have policies that query user_profiles
    - This causes infinite recursion errors

  2. Solution
    - Remove all policies with subqueries to user_profiles
    - Admin operations will use Edge Functions with service role key
    - Keep simple user-level policies

  3. Security
    - Regular users can only access their own data
    - Admin operations must use backend with service role
*/

-- Fix custom_news policies
DROP POLICY IF EXISTS "Admins and Editors can manage custom news" ON custom_news;

-- Public can view active custom news (already exists, no change needed)
-- CREATE POLICY "Everyone can view active custom news" already exists

-- No direct insert/update/delete for regular users
-- All management via Edge Functions with service role

-- Fix user_sessions policies  
DROP POLICY IF EXISTS "Admins can view all sessions" ON user_sessions;

-- Users can still manage their own sessions (already exist)
-- CREATE POLICY "Users can insert own sessions" already exists
-- CREATE POLICY "Users can update own sessions" already exists
-- CREATE POLICY "Users can view own sessions" already exists
