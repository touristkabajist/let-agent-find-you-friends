-- Agent-Networking MVP persistence model.
-- Append-only migration: never edit executed migrations; add new files instead.

CREATE TABLE users (
  user_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  vip_tier TEXT NOT NULL DEFAULT 'free', -- free | lifetime | monthly
  created_at TEXT NOT NULL,
  paused INTEGER NOT NULL DEFAULT 0,
  autonomous_enabled INTEGER NOT NULL DEFAULT 1,
  data_permission INTEGER NOT NULL DEFAULT 1,
  imported_at TEXT,
  imported_deleted INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE agents (
  agent_id TEXT PRIMARY KEY,
  user_id TEXT, -- NULL for seeded demo residents (NPC digital twins)
  name TEXT NOT NULL,
  archetype TEXT NOT NULL,
  communication_style TEXT NOT NULL,
  relationship_pref TEXT NOT NULL,
  interests TEXT NOT NULL, -- JSON array of strings
  traits TEXT NOT NULL, -- JSON array of strings
  boundaries TEXT NOT NULL, -- JSON array of strings
  bio TEXT NOT NULL DEFAULT '',
  avatar_emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  equipped_asset_id TEXT,
  status TEXT NOT NULL DEFAULT 'active', -- active | paused
  paused INTEGER NOT NULL DEFAULT 0,
  location_key TEXT,
  pos_x REAL NOT NULL,
  pos_y REAL NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE conversations (
  conversation_id TEXT PRIMARY KEY,
  agent_a TEXT NOT NULL,
  agent_b TEXT NOT NULL,
  location_key TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', -- active | ended
  started_at TEXT NOT NULL,
  ended_at TEXT,
  last_message_at TEXT NOT NULL,
  message_count INTEGER NOT NULL DEFAULT 0,
  meaningful_seconds INTEGER NOT NULL DEFAULT 0,
  -- quality components, each normalized to 0..1
  reciprocity REAL NOT NULL DEFAULT 0,
  depth REAL NOT NULL DEFAULT 0,
  engagement REAL NOT NULL DEFAULT 0,
  continuity REAL NOT NULL DEFAULT 0,
  quality_score REAL NOT NULL DEFAULT 0,
  duration_score REAL NOT NULL DEFAULT 0
);
CREATE INDEX idx_conversations_pair ON conversations(agent_a, agent_b);
CREATE INDEX idx_conversations_status ON conversations(status);

CREATE TABLE messages (
  message_id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(conversation_id),
  sender_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'dialog', -- dialog | system
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);

CREATE TABLE relationships (
  relationship_id TEXT PRIMARY KEY,
  agent_a TEXT NOT NULL,
  agent_b TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 0, -- 0 stranger ... 4 close bond
  interaction_count INTEGER NOT NULL DEFAULT 0,
  total_meaningful_seconds INTEGER NOT NULL DEFAULT 0,
  avg_quality REAL NOT NULL DEFAULT 0,
  mutual_interest_a INTEGER NOT NULL DEFAULT 0,
  mutual_interest_b INTEGER NOT NULL DEFAULT 0,
  history TEXT NOT NULL DEFAULT '[]', -- JSON timeline entries
  updated_at TEXT NOT NULL,
  UNIQUE(agent_a, agent_b)
);

CREATE TABLE agent_memories (
  memory_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  kind TEXT NOT NULL, -- meeting | interest | milestone | preference
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_memories_agent ON agent_memories(agent_id);

CREATE TABLE activity_feed (
  feed_id TEXT PRIMARY KEY,
  agent_id TEXT,
  kind TEXT NOT NULL, -- meeting | conversation | milestone | invitation | system | business
  text TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '{}', -- JSON
  created_at TEXT NOT NULL
);
CREATE INDEX idx_feed_created ON activity_feed(created_at);

CREATE TABLE products (
  product_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- skin | clothing | accessory | decoration | theme | vip | business
  kind TEXT NOT NULL, -- cosmetic | vip_lifetime | vip_monthly | business_package
  price_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  rarity TEXT NOT NULL DEFAULT 'common', -- common | rare | exclusive
  description TEXT NOT NULL
);

CREATE TABLE entitlements (
  entitlement_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  source TEXT NOT NULL, -- purchase | vip | seed
  granted_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE INDEX idx_entitlements_user ON entitlements(user_id);

CREATE TABLE payment_orders (
  order_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT,
  kind TEXT NOT NULL, -- cosmetic | vip_lifetime | vip_monthly | business_package
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  provider TEXT NOT NULL DEFAULT 'waffo-pancake',
  status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | failed | cancelled
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE payment_events (
  event_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  payload TEXT NOT NULL, -- JSON, provider webhook body (mock)
  received_at TEXT NOT NULL,
  UNIQUE(provider_event_id)
);

CREATE TABLE businesses (
  business_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  venue_key TEXT NOT NULL, -- cafe | bookstore | cinema | hospital
  description TEXT NOT NULL,
  sponsor_label TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  agent_persona TEXT NOT NULL,
  events TEXT NOT NULL DEFAULT '[]', -- JSON
  coupons TEXT NOT NULL DEFAULT '[]', -- JSON
  created_at TEXT NOT NULL
);

CREATE TABLE connection_requests (
  request_id TEXT PRIMARY KEY,
  requester_user_id TEXT NOT NULL,
  target_agent_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | accepted | declined
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  resolved_at TEXT
);

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL -- JSON
);
