/*
  # Fix Password Reset Tokens Recursive Policy

  1. Problem
    - Password reset tokens table has policy that queries user_profiles
    - This causes infinite recursion errors

  2. Solution
    - Remove policy with subquery to user_profiles
    - Password reset creation will use Edge Functions with service role key

  3. Security
    - Regular users can view/update their own tokens
    - Token creation only via Edge Functions with service role
*/

-- Remove the problematic admin policy
DROP POLICY IF EXISTS "Admins can create reset tokens" ON password_reset_tokens;

-- Keep the other policies (they don't have subqueries)
-- "Public can view valid tokens" - OK
-- "Users can update own reset tokens" - OK  
-- "Users can view own reset tokens" - OK
