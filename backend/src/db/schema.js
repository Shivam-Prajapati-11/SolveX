export function createTables(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password      TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user',
      status        TEXT NOT NULL DEFAULT 'Active',
      phone         TEXT DEFAULT '',
      department    TEXT DEFAULT '',
      avatar        TEXT,
      joinDate      TEXT NOT NULL,
      complaintsCount INTEGER NOT NULL DEFAULT 0,
      resolvedCount   INTEGER NOT NULL DEFAULT 0,
      createdAt     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      name         TEXT NOT NULL UNIQUE,
      department   TEXT NOT NULL,
      color        TEXT NOT NULL DEFAULT '#2563EB',
      icon         TEXT NOT NULL DEFAULT '📁',
      description  TEXT DEFAULT '',
      priority     TEXT NOT NULL DEFAULT 'Medium',
      totalComplaints INTEGER NOT NULL DEFAULT 0,
      resolved     INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id                TEXT PRIMARY KEY,
      title             TEXT NOT NULL,
      description       TEXT NOT NULL,
      category          TEXT NOT NULL,
      priority          TEXT NOT NULL DEFAULT 'Medium',
      status            TEXT NOT NULL DEFAULT 'Pending',
      department        TEXT NOT NULL,
      userId            INTEGER,
      userName          TEXT NOT NULL,
      userEmail         TEXT NOT NULL,
      assignedTo        TEXT,
      confidence        INTEGER DEFAULT 0,
      estimatedResolution TEXT DEFAULT '',
      suggestedSolution TEXT DEFAULT '',
      attachments       TEXT DEFAULT '[]',
      createdAt         TEXT NOT NULL,
      updatedAt         TEXT NOT NULL,
      resolvedAt        TEXT,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS comments (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      complaintId TEXT NOT NULL,
      userId      INTEGER,
      userName    TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'User',
      text        TEXT NOT NULL,
      createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS timeline_events (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      complaintId TEXT NOT NULL,
      status      TEXT NOT NULL,
      note        TEXT DEFAULT '',
      createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (complaintId) REFERENCES complaints(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      userId    INTEGER NOT NULL,
      title     TEXT NOT NULL,
      message   TEXT NOT NULL,
      type      TEXT NOT NULL DEFAULT 'info',
      read      INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      email     TEXT NOT NULL,
      code      TEXT NOT NULL,
      purpose   TEXT NOT NULL DEFAULT 'forgot-password',
      used      INTEGER NOT NULL DEFAULT 0,
      verified  INTEGER NOT NULL DEFAULT 0,
      expiresAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_user  ON complaints(userId);
    CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
    CREATE INDEX IF NOT EXISTS idx_complaints_cat    ON complaints(category);
    CREATE INDEX IF NOT EXISTS idx_comments_complaint ON comments(complaintId);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId);
    CREATE INDEX IF NOT EXISTS idx_otp_email           ON otp_codes(email);
  `)

  // Lightweight migrations for existing databases
  migrateColumn(db, 'otp_codes', 'verified', 'ALTER TABLE otp_codes ADD COLUMN verified INTEGER NOT NULL DEFAULT 0')
}

function migrateColumn(db, table, column, alterSql) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all()
  const exists = cols.some(c => c.name === column)
  if (!exists) {
    db.exec(alterSql)
  }
}

export default createTables
