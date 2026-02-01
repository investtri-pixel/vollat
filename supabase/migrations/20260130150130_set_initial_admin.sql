/*
  # Set Initial Admin User

  1. Changes
    - Creates a function to automatically promote wescley.as@gmail.com to Admin role
    - Creates a trigger that runs after user profile creation

  2. Notes
    - Admin user email: wescley.as@gmail.com
    - Initial password: 111289 (user must sign up with these credentials)
*/

-- Function to promote specific user to admin
CREATE OR REPLACE FUNCTION promote_initial_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email = 'wescley.as@gmail.com' THEN
    NEW.role = 'Admin';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to promote admin on profile creation
DROP TRIGGER IF EXISTS on_promote_initial_admin ON user_profiles;
CREATE TRIGGER on_promote_initial_admin
  BEFORE INSERT ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION promote_initial_admin();

-- Also update existing user if already created
UPDATE user_profiles
SET role = 'Admin', updated_at = now()
WHERE email = 'wescley.as@gmail.com';
