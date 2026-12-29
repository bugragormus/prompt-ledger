PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  github_id TEXT UNIQUE NOT NULL,
  username TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(owner_id, slug)
);

CREATE TABLE IF NOT EXISTS model_catalog (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role_hint TEXT NOT NULL,
  default_thinking TEXT NOT NULL,
  supported_thinking_json TEXT NOT NULL,
  max_context_tokens INTEGER NOT NULL,
  max_output_tokens INTEGER NOT NULL,
  input_price_1m REAL NOT NULL,
  output_price_1m REAL NOT NULL,
  cached_input_price_1m REAL,
  cache_min_tokens INTEGER,
  notes_en TEXT NOT NULL DEFAULT '',
  notes_tr TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS feature_cards (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  role_type TEXT NOT NULL DEFAULT 'worker',
  thinking_level TEXT NOT NULL DEFAULT 'HIGH',
  uses_thinking_budget INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  cache_enabled INTEGER NOT NULL DEFAULT 0,
  structured_output INTEGER NOT NULL DEFAULT 1,
  store_enabled INTEGER NOT NULL DEFAULT 1,
  uses_parallel_tools INTEGER NOT NULL DEFAULT 0,
  uses_continuation INTEGER NOT NULL DEFAULT 0,
  avg_input_tokens INTEGER NOT NULL DEFAULT 4000,
  avg_output_tokens INTEGER NOT NULL DEFAULT 1000,
  monthly_requests INTEGER NOT NULL DEFAULT 10000,
  cache_hit_rate REAL NOT NULL DEFAULT 0.0,
  owner_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (model_id) REFERENCES model_catalog(id),
  UNIQUE(project_id, slug)
);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id TEXT PRIMARY KEY,
  feature_card_id TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  user_template TEXT NOT NULL DEFAULT '',
  change_note TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (feature_card_id) REFERENCES feature_cards(id) ON DELETE CASCADE,
  UNIQUE(feature_card_id, version_number)
);

CREATE TABLE IF NOT EXISTS guardrail_templates (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_tr TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_tr TEXT NOT NULL,
  applies_to_models_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS feature_guardrails (
  id TEXT PRIMARY KEY,
  feature_card_id TEXT NOT NULL,
  template_id TEXT,
  custom_title TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT NOT NULL DEFAULT '',
  checked_at TEXT,
  FOREIGN KEY (feature_card_id) REFERENCES feature_cards(id) ON DELETE CASCADE,
  FOREIGN KEY (template_id) REFERENCES guardrail_templates(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_cards_project ON feature_cards(project_id);
CREATE INDEX IF NOT EXISTS idx_prompts_card ON prompt_versions(feature_card_id);
CREATE INDEX IF NOT EXISTS idx_guardrails_card ON feature_guardrails(feature_card_id);
