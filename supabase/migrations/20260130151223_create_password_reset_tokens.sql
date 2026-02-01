/*
  # Password Reset Tokens Table

  1. New Tables
    - `password_reset_tokens`
      - `id` (uuid, primary key) - Unique identifier
      - `user_id` (uuid, foreign key) - References auth.users
      - `token` (text, unique) - Reset token (UUID format)
      - `expires_at` (timestamptz) - Token expiration time (1 hour from creation)
      - `used` (boolean) - Whether token has been used
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - Enable RLS on `password_reset_tokens` table
    - Add policy for users to view their own reset tokens
    - Add policy for admins to create reset tokens
    - Add policy for users to mark tokens as used when resetting password

  3. Indexes
    - Add unique index on token for fast and secure lookup
    - Add index on user_id for querying user tokens
    - Add index on expires_at for cleanup queries

  4. Important Notes
    - Tokens expire after 1 hour for security
    - Tokens are single-use (marked as used after password reset)
    - Admins can generate reset tokens via admin panel
*/

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  used boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reset tokens"
  ON password_reset_tokens
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can create reset tokens"
  ON password_reset_tokens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.id = auth.uid()
      AND user_profiles.role = 'Admin'
    )
  );

CREATE POLICY "Users can update own reset tokens"
  ON password_reset_tokens
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can view valid tokens"
  ON password_reset_tokens
  FOR SELECT
  TO anon
  USING (used = false AND expires_at > now());

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);