-- Add playlist_links column for storing shared playlists
ALTER TABLE customer_preferences
ADD COLUMN IF NOT EXISTS playlist_links JSONB DEFAULT '[]';