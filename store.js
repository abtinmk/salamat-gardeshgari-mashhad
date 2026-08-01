const fs = require('fs');
const path = require('path');

// A tiny flat-file "database". No native dependencies, no compilation —
// just reads/writes a JSON array. Perfectly fine at this volume (a
// registration form gets dozens/hundreds of submissions, not millions).
const DB_PATH = process.env.DB_PATH || path.join('data', 'submissions.json');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

function readAll() {
  if (!fs.existsSync(DB_PATH)) return [];
  const raw = fs.readFileSync(DB_PATH, 'utf8').trim();
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error(`[store] Failed to parse ${DB_PATH}:`, err.message);
    return [];
  }
}

function writeAll(rows) {
  fs.writeFileSync(DB_PATH, JSON.stringify(rows, null, 2));
}

function insert(record) {
  const rows = readAll();
  const id = rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1;
  const row = {
    id,
    status: 'pending',
    created_at: new Date().toISOString(),
    ...record,
  };
  rows.push(row);
  writeAll(rows);
  return row;
}

function trackCodeExists(trackCode) {
  return readAll().some((r) => r.track_code === trackCode);
}

function getAll() {
  return readAll().sort((a, b) => b.id - a.id);
}

function getById(id) {
  return readAll().find((r) => String(r.id) === String(id));
}

function updateStatus(id, status) {
  const rows = readAll();
  const row = rows.find((r) => String(r.id) === String(id));
  if (row) {
    row.status = status;
    writeAll(rows);
  }
  return row;
}

module.exports = { insert, trackCodeExists, getAll, getById, updateStatus };
