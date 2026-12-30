const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data", "karaoke.json");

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

// Simpan 1 nilai baru buat 1 penyanyi (dipanggil sekali per vote pas sesi ditutup)
function addScore(guildId, userId, score) {
  const db = loadDB();
  const k = key(guildId, userId);
  if (!db[k]) db[k] = { totalScore: 0, totalVotes: 0 };
  db[k].totalScore += score;
  db[k].totalVotes += 1;
  saveDB(db);
  return db[k];
}

function getLeaderboard(guildId, limit = 10) {
  const db = loadDB();
  const prefix = `${guildId}_`;
  return Object.entries(db)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, d]) => ({
      userId: k.slice(prefix.length),
      totalScore: d.totalScore,
      totalVotes: d.totalVotes,
      average: d.totalVotes > 0 ? d.totalScore / d.totalVotes : 0,
    }))
    .sort((a, b) => b.average - a.average)
    .slice(0, limit);
}

function resetLeaderboard(guildId) {
  const db = loadDB();
  const prefix = `${guildId}_`;
  for (const k of Object.keys(db)) {
    if (k.startsWith(prefix)) delete db[k];
  }
  saveDB(db);
}

module.exports = { addScore, getLeaderboard, resetLeaderboard };
