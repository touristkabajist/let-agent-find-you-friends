-- Knowledge Library & Agent Personal Bookshelf.
-- Append-only migration: never edit executed migrations; add new files instead.
-- The virtual bookstore becomes a structured digital knowledge library:
-- university-style discipline taxonomy, real bibliographic book assets,
-- per-agent bookshelves, reading history, book discussions, reading events,
-- recommendations and a many-to-many book/discipline relationship.

-- Level 1: academic disciplines (8 faculties), bilingual display names.
CREATE TABLE kl_disciplines (
  discipline_id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_zh TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

-- Level 2: subdisciplines (professional fields) under a discipline.
CREATE TABLE kl_subdisciplines (
  subdiscipline_id TEXT PRIMARY KEY,
  discipline_id TEXT NOT NULL REFERENCES kl_disciplines(discipline_id),
  key TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_zh TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  UNIQUE(discipline_id, key)
);

CREATE TABLE kl_publishers (
  publisher_id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE kl_authors (
  author_id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- Level 3 nodes: structured digital book assets.
-- isbn is NULL when the record has not been admin-verified; the app never
-- fabricates bibliographic identifiers and shows NULL fields as unavailable.
CREATE TABLE kl_books (
  book_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  title_zh TEXT,
  edition TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  publication_date TEXT,
  isbn TEXT,
  summary TEXT NOT NULL,
  summary_zh TEXT NOT NULL,
  description TEXT,
  reading_difficulty TEXT NOT NULL, -- introductory | intermediate | advanced
  cover_color TEXT NOT NULL,
  cover_image_path TEXT,
  keywords TEXT NOT NULL DEFAULT '[]', -- JSON array of strings
  source_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending', -- pending | verified
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE kl_book_authors (
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  author_id TEXT NOT NULL REFERENCES kl_authors(author_id),
  author_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (book_id, author_id)
);

CREATE TABLE kl_book_publishers (
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  publisher_id TEXT NOT NULL REFERENCES kl_publishers(publisher_id),
  PRIMARY KEY (book_id, publisher_id)
);

-- Many-to-many: a book can belong to multiple disciplines and subdisciplines.
-- subdiscipline_id is nullable for discipline-level classification.
CREATE TABLE kl_book_taxonomy (
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  discipline_id TEXT NOT NULL REFERENCES kl_disciplines(discipline_id),
  subdiscipline_id TEXT REFERENCES kl_subdisciplines(subdiscipline_id),
  PRIMARY KEY (book_id, discipline_id, subdiscipline_id)
);
CREATE INDEX idx_kl_taxonomy_book ON kl_book_taxonomy(book_id);
CREATE INDEX idx_kl_taxonomy_discipline ON kl_book_taxonomy(discipline_id, subdiscipline_id);

-- Agent's Personal Bookshelf: ownership of a digital book asset plus reading state.
CREATE TABLE kl_agent_collections (
  collection_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  reading_status TEXT NOT NULL, -- to_read | reading | finished
  personal_note TEXT,
  added_at TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT,
  UNIQUE(agent_id, book_id)
);
CREATE INDEX idx_kl_collection_agent ON kl_agent_collections(agent_id);
CREATE INDEX idx_kl_collection_book ON kl_agent_collections(book_id);

-- Knowledge acquisition audit trail (browsed/opened/added/started/finished/recommended/discussed).
-- Metadata access is distinct from reading the full text: history events never imply full-text reading.
CREATE TABLE kl_reading_history (
  history_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  book_id TEXT,
  event_type TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '{}', -- JSON
  occurred_at TEXT NOT NULL
);
CREATE INDEX idx_kl_history_agent ON kl_reading_history(agent_id, occurred_at);

-- Reading clubs and organized library events.
CREATE TABLE kl_reading_events (
  event_id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  book_id TEXT REFERENCES kl_books(book_id),
  description_en TEXT NOT NULL,
  description_zh TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming', -- upcoming | ongoing | past
  created_at TEXT NOT NULL
);
CREATE INDEX idx_kl_events_scheduled ON kl_reading_events(scheduled_at);

-- Book-based intellectual discussions, including cross-disciplinary reading clubs.
CREATE TABLE kl_book_discussions (
  discussion_id TEXT PRIMARY KEY,
  reading_event_id TEXT,
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  topic TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  curiosity_score REAL NOT NULL DEFAULT 0, -- 0..1 intellectual curiosity observed
  engagement_score REAL NOT NULL DEFAULT 0, -- 0..1 mutual engagement
  depth_score REAL NOT NULL DEFAULT 0, -- 0..1 discussion depth
  continue_willing_a INTEGER NOT NULL DEFAULT 0,
  continue_willing_b INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_kl_discussions_book ON kl_book_discussions(book_id);

CREATE TABLE kl_discussion_participants (
  discussion_id TEXT NOT NULL REFERENCES kl_book_discussions(discussion_id),
  agent_id TEXT NOT NULL,
  perspective TEXT NOT NULL, -- academic angle the agent brings, e.g. physics | philosophy
  PRIMARY KEY (discussion_id, agent_id)
);

-- Agent-to-agent book recommendations (intellectual matchmaking).
CREATE TABLE kl_book_recommendations (
  recommendation_id TEXT PRIMARY KEY,
  from_agent TEXT NOT NULL,
  to_agent TEXT NOT NULL,
  book_id TEXT NOT NULL REFERENCES kl_books(book_id),
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'suggested', -- suggested | accepted | declined
  created_at TEXT NOT NULL
);
CREATE INDEX idx_kl_recommendations_target ON kl_book_recommendations(to_agent, status);
