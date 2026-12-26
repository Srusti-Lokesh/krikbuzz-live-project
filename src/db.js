// Lightweight SQLite storage. No PostgreSQL server or separate database installation required.
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
let db;
const dbFile = path.join(__dirname, '..', 'data', 'krikbuzz.sqlite');
function persist() {
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dbFile, Buffer.from(db.export()));
}
function adapt(sql) {
  return sql
    .replace(/\bSERIAL PRIMARY KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\bBIGSERIAL PRIMARY KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\bTIMESTAMPTZ\b/gi, 'TEXT')
    .replace(/\bDEFAULT\s+now\(\)/gi, 'DEFAULT CURRENT_TIMESTAMP')
    .replace(/::int\b/gi, '')
    .replace(/COUNT\(\*\)\s+FILTER\s*\(\s*WHERE\s+wicket\s*\)/gi, 'SUM(CASE WHEN wicket THEN 1 ELSE 0 END)')
    .replace(/COUNT\(\*\)\s+FILTER\s*\(\s*WHERE\s+ball_no\s*>\s*0\s*\)/gi, 'SUM(CASE WHEN ball_no > 0 THEN 1 ELSE 0 END)')
    .replace(/now\(\)\s*-\s*interval\s+'10 seconds'/gi, "datetime('now','-10 seconds')");
}
async function query(sql, params = []) {
  if (!db) throw new Error('Database has not been initialized');
  const statement = adapt(sql);
  const stmt = db.prepare(statement);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    const hasRows = /\b(SELECT|RETURNING)\b/i.test(statement);
    const rowCount = hasRows ? rows.length : db.getRowsModified();
    if (!/^\s*(SELECT|PRAGMA)\b/i.test(statement)) persist();
    return { rows, rowCount };
  } finally { stmt.free(); }
}
async function initDb() {
  const SQL = await initSqlJs({ locateFile: file => require.resolve('sql.js/dist/' + file) });
  if (fs.existsSync(dbFile)) db = new SQL.Database(fs.readFileSync(dbFile));
  else db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'fan', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, title TEXT NOT NULL, team_a TEXT NOT NULL, team_b TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'live', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS balls (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE, seq INTEGER NOT NULL, innings INTEGER NOT NULL, over_no INTEGER NOT NULL, ball_no INTEGER NOT NULL, batter TEXT NOT NULL, bowler TEXT NOT NULL, runs INTEGER NOT NULL, extras INTEGER NOT NULL DEFAULT 0, wicket INTEGER NOT NULL DEFAULT 0, commentary TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(match_id, seq));
  CREATE INDEX IF NOT EXISTS balls_match_seq_idx ON balls(match_id, seq);
  CREATE TABLE IF NOT EXISTS predictions (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, innings INTEGER NOT NULL, over_no INTEGER NOT NULL, bucket TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(match_id,user_id,innings,over_no));
  CREATE TABLE IF NOT EXISTS chat (id INTEGER PRIMARY KEY AUTOINCREMENT, match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, user_name TEXT NOT NULL, text TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);
  const exists = await query('SELECT id FROM matches WHERE id=$1', ['demo']);
  if (!exists.rowCount) await query('INSERT INTO matches(id,title,team_a,team_b) VALUES($1,$2,$3,$4)', ['demo','India vs Australia — Live Demo','India','Australia']);
  persist();
}
module.exports = { query, initDb };
