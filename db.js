// ================================================================
//  Database sederhana berbasis file JSON buat nyimpen XP tiap user,
//  plus data karaoke & galeri. Data disimpan per server (guild).
// ================================================================

const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data", "users.json");
const KARAOKE_PATH = path.join(__dirname, "data", "karaoke.json");
const GALERI_PATH = path.join(__dirname, "data", "galeri.json");

function ensureDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({}, null, 2));
  }
}

function loadDB() {
  ensureDB();
  const raw = fs.readFileSync(DB_PATH, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    // Kalau file rusak/kosong, mulai dari database kosong lagi
    return {};
  }
}

function saveDB(data) {
  ensureDB();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function makeKey(guildId, userId) {
  return `${guildId}_${userId}`;
}

function getUser(guildId, userId) {
  const db = loadDB();
  const key = makeKey(guildId, userId);
  if (!db[key]) {
    db[key] = { xp: 0, lastDaily: 0, lastKerja: 0 };
    saveDB(db);
  }
  return db[key];
}

function updateUser(guildId, userId, updates) {
  const db = loadDB();
  const key = makeKey(guildId, userId);
  if (!db[key]) db[key] = { xp: 0, lastDaily: 0, lastKerja: 0 };
  db[key] = { ...db[key], ...updates };
  saveDB(db);
  return db[key];
}

function getLeaderboard(guildId, limit = 10) {
  const db = loadDB();
  const prefix = `${guildId}_`;
  return Object.entries(db)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, data]) => ({
      userId: key.slice(prefix.length),
      ...data,
    }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, limit);
}

// ================================================================
//  KARAOKE
// ================================================================
function ensureFile(filePath, defaultData = {}) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
  }
}

function loadFile(filePath, fallback = {}) {
  ensureFile(filePath, fallback);
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function saveFile(filePath, data) {
  ensureFile(filePath, Array.isArray(data) ? [] : {});
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function getKaraokeData() {
  return loadFile(KARAOKE_PATH, {});
}

function saveKaraokeData(data) {
  saveFile(KARAOKE_PATH, data);
}

function createKaraokeSession(guildId, messageId, singerId, singerName) {
  const data = getKaraokeData();
  if (!data[guildId]) data[guildId] = {};
  data[guildId][messageId] = { singerId, singerName, scores: [] };
  saveKaraokeData(data);
}

function getKaraokeSession(guildId, messageId) {
  const data = getKaraokeData();
  return data[guildId]?.[messageId] || null;
}

function addKaraokeScore(guildId, messageId, judgeId, score) {
  const data = getKaraokeData();
  const session = data[guildId]?.[messageId];
  if (!session) return null;
  const existing = session.scores.find((s) => s.judgeId === judgeId);
  if (existing) existing.score = score;
  else session.scores.push({ judgeId, score });
  saveKaraokeData(data);
  return session;
}

function getKaraokeLeaderboard(guildId) {
  const data = getKaraokeData();
  const sessions = data[guildId] || {};
  const map = {};

  for (const session of Object.values(sessions)) {
    if (!session.scores.length) continue;
    const total = session.scores.reduce((a, b) => a + b.score, 0);

    if (!map[session.singerId]) {
      map[session.singerId] = {
        userId: session.singerId,
        name: session.singerName,
        total: 0,
        judges: 0,
        sessions: 0,
      };
    }
    map[session.singerId].total += total;
    map[session.singerId].judges += session.scores.length;
    map[session.singerId].sessions += 1;
  }

  return Object.values(map)
    .map((u) => ({ ...u, avg: u.judges ? u.total / u.judges : 0 }))
    .sort((a, b) => b.avg - a.avg);
}

function resetKaraokeLeaderboard(guildId) {
  const data = getKaraokeData();
  data[guildId] = {};
  saveKaraokeData(data);
}

// ================================================================
//  GALERI
// ================================================================
function getGaleriData() {
  return loadFile(GALERI_PATH, {});
}

function saveGaleriData(data) {
  saveFile(GALERI_PATH, data);
}

function incrementGaleriUpload(guildId, userId, name) {
  const data = getGaleriData();
  if (!data[guildId]) data[guildId] = {};
  if (!data[guildId][userId]) {
    data[guildId][userId] = { name, likes: 0, uploads: 0, likedBy: [] };
  }
  data[guildId][userId].name = name;
  data[guildId][userId].uploads += 1;
  saveGaleriData(data);
}

function addGaleriLike(guildId, ownerId, likerId) {
  const data = getGaleriData();
  if (!data[guildId]?.[ownerId]) return;
  const user = data[guildId][ownerId];
  if (user.likedBy.includes(likerId)) return;
  user.likedBy.push(likerId);
  user.likes += 1;
  saveGaleriData(data);
}

function getGaleriLeaderboard(guildId) {
  const data = getGaleriData();
  const users = data[guildId] || {};
  const list = Object.entries(users).map(([id, v]) => ({ userId: id, ...v }));
  return {
    topLike: [...list].sort((a, b) => b.likes - a.likes).slice(0, 10),
    topUpload: [...list].sort((a, b) => b.uploads - a.uploads).slice(0, 10),
  };
}

module.exports = {
  // XP
  getUser,
  updateUser,
  getLeaderboard,

  // Karaoke
  createKaraokeSession,
  getKaraokeSession,
  addKaraokeScore,
  getKaraokeLeaderboard,
  resetKaraokeLeaderboard,
  getKaraokeData,

  // Galeri
  incrementGaleriUpload,
  addGaleriLike,
  getGaleriLeaderboard,
};