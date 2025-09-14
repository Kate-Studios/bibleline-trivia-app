-- Drop password hash as Clerk will handle authentication
ALTER TABLE users DROP COLUMN IF EXISTS password_hash;

-- Add a column to store the user's image URL from Clerk
ALTER TABLE users ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Drop the user_tokens table as it's no longer needed
DROP TABLE IF EXISTS user_tokens;
