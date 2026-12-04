// SQLite database.
const Database = require('better-sqlite3');

const db = new Database('beyond_sight.db');

// Create the users table if it does not exist yet.
db.prepare(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    birthday TEXT,
    topic TEXT,
    role TEXT NOT NULL DEFAULT 'user'
  )
`).run();

module.exports = db;
