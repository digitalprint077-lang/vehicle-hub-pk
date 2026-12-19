-- Vehicle Hub PK admin schema.
-- Apply with: npx wrangler d1 migrations apply vehicle-hub-pk-admin --local
-- Production apply waits for an approved deploy.

PRAGMA foreign_keys = ON;

CREATE TABLE admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  totp_secret_enc TEXT,
  totp_enabled INTEGER NOT NULL DEFAULT 0 CHECK (totp_enabled IN (0, 1)),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name IN ('owner', 'publisher', 'editor', 'auditor'))
);

CREATE TABLE permissions (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE
);

CREATE TABLE role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id TEXT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_hash TEXT NOT NULL,
  pending_2fa INTEGER NOT NULL DEFAULT 0 CHECK (pending_2fa IN (0, 1)),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER,
  ip_hash TEXT,
  user_agent TEXT
);

CREATE TABLE login_attempts (
  id TEXT PRIMARY KEY,
  email_normalized TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  attempted_at INTEGER NOT NULL,
  success INTEGER NOT NULL CHECK (success IN (0, 1))
);

CREATE TABLE recovery_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  used_at INTEGER
);

CREATE TABLE provinces (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  region_slug TEXT,
  guide_path TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE government_links (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  region_slug TEXT,
  service_key TEXT,
  last_verified_at INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE service_links (
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  government_link_id TEXT NOT NULL REFERENCES government_links(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (service_id, government_link_id)
);

CREATE TABLE districts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  province_slug TEXT NOT NULL,
  logo_media_id TEXT,
  portal_path TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE guides (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  path TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  current_revision_id TEXT,
  published_revision_id TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE guide_sections (
  id TEXT PRIMARY KEY,
  revision_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  heading TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT ''
);

CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  starts_at INTEGER,
  ends_at INTEGER,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'unpublished')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE seo_metadata (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL DEFAULT '',
  og_title TEXT NOT NULL DEFAULT '',
  og_description TEXT NOT NULL DEFAULT '',
  og_image TEXT NOT NULL DEFAULT '',
  robots TEXT NOT NULL DEFAULT 'index,follow',
  sitemap_include INTEGER NOT NULL DEFAULT 1 CHECK (sitemap_include IN (0, 1)),
  updated_at INTEGER NOT NULL,
  UNIQUE (entity_type, entity_id)
);

CREATE TABLE fee_schedules (
  id TEXT PRIMARY KEY,
  region_slug TEXT NOT NULL,
  fee_key TEXT NOT NULL,
  amount_text TEXT NOT NULL DEFAULT '',
  basis TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  verified_at INTEGER,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'unverified')),
  updated_at INTEGER NOT NULL,
  UNIQUE (region_slug, fee_key)
);

CREATE TABLE media (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL UNIQUE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  alt_text TEXT NOT NULL DEFAULT '',
  public_path TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'archived')),
  uploaded_by TEXT REFERENCES admin_users(id),
  created_at INTEGER NOT NULL
);

CREATE TABLE content_revisions (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  created_by TEXT REFERENCES admin_users(id),
  created_at INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (entity_type, entity_id, revision_number)
);

CREATE TABLE publish_jobs (
  id TEXT PRIMARY KEY,
  requested_by TEXT REFERENCES admin_users(id),
  status TEXT NOT NULL CHECK (status IN ('blocked', 'queued', 'succeeded', 'failed')),
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  validation_json TEXT NOT NULL DEFAULT '{}',
  public_version_id TEXT
);

CREATE TABLE link_checks (
  id TEXT PRIMARY KEY,
  government_link_id TEXT NOT NULL REFERENCES government_links(id) ON DELETE CASCADE,
  checked_at INTEGER NOT NULL,
  http_status INTEGER,
  result TEXT NOT NULL CHECK (result IN ('ok', 'inconclusive', 'failed')),
  detail TEXT NOT NULL DEFAULT ''
);

CREATE TABLE activity_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES admin_users(id),
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT REFERENCES admin_users(id)
);

CREATE TABLE backup_exports (
  id TEXT PRIMARY KEY,
  created_by TEXT REFERENCES admin_users(id),
  created_at INTEGER NOT NULL,
  byte_size INTEGER NOT NULL,
  table_count INTEGER NOT NULL
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
CREATE INDEX idx_login_attempts_email ON login_attempts(email_normalized, attempted_at);
CREATE INDEX idx_login_attempts_ip ON login_attempts(ip_hash, attempted_at);
CREATE INDEX idx_activity_created ON activity_logs(created_at);
CREATE INDEX idx_revisions_entity ON content_revisions(entity_type, entity_id, revision_number);
CREATE INDEX idx_guides_status ON guides(status);
CREATE INDEX idx_links_region ON government_links(region_slug);

INSERT INTO roles (id, name) VALUES
  ('role_owner', 'owner'),
  ('role_publisher', 'publisher'),
  ('role_editor', 'editor'),
  ('role_auditor', 'auditor');

INSERT INTO permissions (id, key) VALUES
  ('perm_dashboard_read', 'dashboard.read'),
  ('perm_provinces_read', 'provinces.read'),
  ('perm_provinces_write', 'provinces.write'),
  ('perm_services_read', 'services.read'),
  ('perm_services_write', 'services.write'),
  ('perm_portals_read', 'portals.read'),
  ('perm_portals_write', 'portals.write'),
  ('perm_guides_read', 'guides.read'),
  ('perm_guides_write', 'guides.write'),
  ('perm_seo_read', 'seo.read'),
  ('perm_seo_write', 'seo.write'),
  ('perm_announcements_read', 'announcements.read'),
  ('perm_announcements_write', 'announcements.write'),
  ('perm_links_read', 'links.read'),
  ('perm_media_read', 'media.read'),
  ('perm_media_write', 'media.write'),
  ('perm_users_manage', 'users.manage'),
  ('perm_activity_read', 'activity.read'),
  ('perm_settings_manage', 'settings.manage'),
  ('perm_content_publish', 'content.publish'),
  ('perm_backup_manage', 'backup.manage'),
  ('perm_revisions_rollback', 'revisions.rollback');

INSERT INTO role_permissions (role_id, permission_id)
SELECT 'role_owner', id FROM permissions;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 'role_publisher', id FROM permissions
WHERE key NOT IN ('users.manage', 'settings.manage', 'backup.manage');

INSERT INTO role_permissions (role_id, permission_id)
SELECT 'role_editor', id FROM permissions
WHERE key IN (
  'dashboard.read',
  'provinces.read', 'provinces.write',
  'services.read', 'services.write',
  'portals.read', 'portals.write',
  'guides.read', 'guides.write',
  'seo.read', 'seo.write',
  'announcements.read', 'announcements.write',
  'links.read',
  'media.read', 'media.write'
);

INSERT INTO role_permissions (role_id, permission_id)
SELECT 'role_auditor', id FROM permissions
WHERE key IN (
  'dashboard.read',
  'provinces.read',
  'services.read',
  'portals.read',
  'guides.read',
  'seo.read',
  'announcements.read',
  'links.read',
  'media.read',
  'activity.read'
);

INSERT INTO settings (key, value_json, updated_at, updated_by) VALUES
  ('publishing', '{"connected":false,"requires":["owner","publisher"]}', 0, NULL),
  ('site', '{"publicHost":"vehiclehubpk.com","adminHost":"admin.vehiclehubpk.com"}', 0, NULL);
