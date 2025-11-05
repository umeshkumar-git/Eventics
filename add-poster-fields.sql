-- Add poster fields to events table
ALTER TABLE events 
ADD COLUMN poster_url TEXT,
ADD COLUMN poster_path TEXT;

-- Add index for poster fields
CREATE INDEX idx_events_poster_url ON events(poster_url) WHERE poster_url IS NOT NULL;

-- Update the updated_at trigger to handle poster updates
-- (The trigger already exists, so this is just a comment for reference)

-- Success message
SELECT 'Poster fields added to events table successfully!' as message;