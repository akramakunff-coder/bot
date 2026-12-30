// Anti-nuke, anti-raid, dan anti-bot FROSTLINE
const { AuditLogEvent: A, ChannelType, EmbedBuilder, PermissionsBitField } = require("discord.js");

// ====== EDIT DI SINI ======
const LOG = "🛡️┆log-keamanan";
const TRUSTED = []; // ID orang/bot tepercaya, contoh: ["123456789012345678"]
const BATAS_NUKE = 3;          // aksi berbahaya...
const JENDELA_NUKE = 20 * 1000; // ...dalam 20 detik
const BATAS_RAID = 6;          // member masuk...
const JENDELA_RAID = 30 * 1000; // ...dalam 30 detik
const DURASI_RAID = 10 * 60 * 1000; // lama mode raid & timeout
// ==========================

const BERBAHAYA = {
  [A.ChannelDelete]: "Hapus channel",
  [A.ChannelCreate]: "Buat channel",
  [A.RoleDelete]: "Hapus role",
  [A.MemberBanAdd]: "Ban member",
  [A.MemberKick]: "Kick member",
  [A.WebhookCreate]: "Buat webhook",
};

async function lapor(guild, judul, isi) {
  try {
    let ch = guild.channels.cache.find((c) => c.name === LOG);
    if (!ch) {
      ch = await guild.channels.create({
        name: LOG, type: ChannelType.GuildText,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: guild.client.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
        ],
      });
    }
    await ch.send({ embeds: [new EmbedBuilder().setColor("#C0392B").setTitle(judul).setDescription(isi).setTimestamp()] });
  } catch (err) {
    console.error(err);
  }
}

module.exports = (client) => {
  const aksi = new Map();   // pelaku -> waktu aksi
  const masuk = new Map();  // guildId -> [{ waktu, member }]
  const raid = new Map();   // guildId -> berakhir

  const aman = (guild, id) => id === guild.ownerId || id === client.user.id || TRUSTED.includes(id);

  // Cabut semua role pelaku; kalau pelakunya bot, keluarkan
  async function lumpuhkan(guild, id) {
    const m = await guild.members.fetch(id).catch(() => null);
    if (!m) return "Pelaku sudah tidak ada di server";
    try {
      if (m.user.bot) { await m.kick("Anti-nuke"); return "Bot dikeluarkan"; }
      const roles = m.roles.cache.filter((r) => r.editable && r.id !== guild.id);
      await m.roles.remove(roles, "Anti-nuke");
      return m.roles.cache.some((r) => r.permissions.has(PermissionsBitField.Flags.Administrator))
        ? "⚠️ Masih punya role Administrator, cabut manual!"
        : "Role pelaku dicabut";
    } catch {
      return "⚠️ GAGAL, posisi role bot kurang tinggi. Tindak manual!";
    }
  }

  client.on("guildAuditLogEntryCreate", async (e, guild) => {
    // Bot asing dimasukkan oleh selain owner/tepercaya
    if (e.action === A.BotAdd && !aman(guild, e.executorId)) {
      const bot = await guild.members.fetch(e.targetId).catch(() => null);
      const ok = bot && (await bot.kick("Anti-bot: tidak diizinkan").then(() => true, () => false));
      return lapor(guild, "🤖 BOT ASING", `Bot <@${e.targetId}> dimasukkan oleh <@${e.executorId}>.\nTindakan: ${ok ? "Bot dikeluarkan" : "⚠️ Gagal, keluarkan manual"}`);
    }

    if (!BERBAHAYA[e.action]) return;
    // Aksi lewat command bot (/banned) dihitung atas nama moderatornya
    const tag = e.executorId === client.user.id && / \| oleh:(\d+)$/.exec(e.reason || "");
    const pelaku = tag ? tag[1] : e.executorId;
    if (aman(guild, pelaku)) return;

    const key = `${guild.id}_${pelaku}`;
    const daftar = [...(aksi.get(key) || []), Date.now()].filter((t) => Date.now() - t < JENDELA_NUKE);
    aksi.set(key, daftar);
    if (daftar.length !== BATAS_NUKE) return;
    const hasil = await lumpuhkan(guild, pelaku);
    await lapor(guild, "🚨 ANTI-NUKE", `Pelaku: <@${pelaku}>\nAksi terakhir: ${BERBAHAYA[e.action]}\nTindakan: ${hasil}\n<@${guild.ownerId}> segera cek!`);
  });

  client.on("guildMemberAdd", async (member) => {
    if (member.user.bot) return;
    const g = member.guild.id;
    const now = Date.now();
    const daftar = [...(masuk.get(g) || []), { waktu: now, member }].filter((x) => now - x.waktu < JENDELA_RAID);
    masuk.set(g, daftar);

    const tahan = (m) => m.timeout(DURASI_RAID, "Anti-raid").catch(console.error);
    if ((raid.get(g) || 0) > now) return tahan(member);
    if (daftar.length >= BATAS_RAID) {
      raid.set(g, now + DURASI_RAID);
      await Promise.all(daftar.map((x) => tahan(x.member)));
      await lapor(member.guild, "⚠️ ANTI-RAID AKTIF", `${daftar.length} member masuk dalam waktu singkat.\nMereka dan member baru berikutnya di-timeout 10 menit.\nKetik \`!raidoff\` untuk mematikan.`);
    }
  });

  client.on("messageCreate", async (m) => {
    if (m.content.trim().toLowerCase() !== "!raidoff" || !m.guild) return;
    if (!m.member?.permissions.has(PermissionsBitField.Flags.Administrator)) return;
    raid.delete(m.guild.id);
    masuk.delete(m.guild.id);
    await m.reply("✅ Mode raid dimatikan. Timeout yang sudah terpasang bisa dicabut dengan `/untimeout`.");
  });
};
