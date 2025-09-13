-- Drop password hash as Clerk will handle authentication
ALTER TABLE users DROP COLUMN password_hash;

-- Add a column to store the user's image URL from Clerk
ALTER TABLE users ADD COLUMN image_url TEXT;

-- Drop the user_tokens table as it's no longer needed
DROP TABLE user_tokens;
