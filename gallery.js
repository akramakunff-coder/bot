const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data", "gallery.json");

function ensureDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) fs.writeFileSync(DB_PATH, JSON.stringify({}, null, 2));
}
function loadDB() {
  ensureDB();
  try { return JSON.parse(fs.readFileSync(DB_PATH, "utf8")); } catch { return {}; }
}
function saveDB(data) { ensureDB(); fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2)); }
function key(guildId, userId) { return `${guildId}_${userId}`; }

function addUpload(guildId, userId) {
  const db = loadDB();
  const k = key(guildId, userId);
  if (!db[k]) db[k] = { uploads: 0, likes: 0 };
  db[k].uploads += 1;
  saveDB(db);
}

function changeLikes(guildId, userId, delta) {
  const db = loadDB();
  const k = key(guildId, userId);
  if (!db[k]) db[k] = { uploads: 0, likes: 0 };
  db[k].likes = Math.max(0, db[k].likes + delta);
  saveDB(db);
}

function getTop(guildId, field, limit = 10) {
  const db = loadDB();
  const prefix = `${guildId}_`;
  return Object.entries(db)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, d]) => ({ userId: k.slice(prefix.length), ...d }))
    .sort((a, b) => b[field] - a[field])
    .slice(0, limit);
}

function resetGallery(guildId) {
  const db = loadDB();
  const prefix = `${guildId}_`;
  for (const k of Object.keys(db)) {
    if (k.startsWith(prefix)) delete db[k];
  }
  saveDB(db);
}

module.exports = { addUpload, changeLikes, getTop, resetGallery };
