// Log moderasi & automod anti-toxic FROSTLINE
const fs = require("fs");
const path = require("path");
const { ApplicationCommandOptionType, AuditLogEvent, ChannelType, EmbedBuilder, PermissionsBitField } = require("discord.js");

// ====== EDIT DI SINI ======
const CHANNELS = {
  timeout: "╭─・🔨┆timeout",
  untimeout: "├─・⏳┆un-timeout",
  ban: "├─・⛔┆banned",
  unban: "├─・✅┆unbanned",
  automod: "╰─・⚠️┆log-pelanggaran",
};
const KATA_TERLARANG = [
  "anjing", "anjg", "anjir", "anjay", "anjrit", "anjim", "anjink", "anjeng",
  "asu", "asw", "bangsat", "bngst", "bgst", "bgsd", "bangke", "bajingan",
  "brengsek", "brngsek", "kampret", "keparat", "bedebah", "laknat", "sialan", "tai",
  "taik", "tahi", "bacot", "bacod", "goblok", "gblk", "gblg", "goblog",
  "tolol", "tlol", "dongo", "dungu", "bego", "bloon", "idiot", "bodoh",
  "jancok", "jancuk", "jancik", "ndasmu", "raimu", "kontol", "kntl", "kontl",
  "memek", "mmk", "pepek", "peler", "titit", "ngentot", "entot", "ngewe",
  "colmek", "njir", "njay", "njrit", "btch", "bstrd", "fck", "fuk",
  "sht", "wtf", "stfu", "gtfo", "omfg", "fuck", "fucking", "fucked",
  "motherfucker", "shit", "bitch", "bastard", "asshole", "ashole", "arsehole", "dick",
  "dickhead", "pussy", "prick", "cunt", "twat", "wanker", "douche", "douchebag",
  "asswipe", "dipshit", "shithead", "fuckface", "fuckwit", "slut", "whore", "scumbag",
  "jackass", "dumbass", "shitface", "shitbag", "fuckboy", "anjinggg", "anjayyy", "anjrittt",
  "bangsatt", "goblokkk", "tololll", "kontolll", "memekkk", "jancokkk", "jancukkk", "bacottt",
  "ngentott", "entott", "fuckkk", "bitchhh", "anjinkkk", "anjenggg", "gobloggg", "bangkeee",
  "brengsekk", "kamprett", "sialannn",
];
const TIMEOUT_AUTOMOD_MENIT = 5; // hukuman di peringatan ke-3
// ==========================

const DB = path.join(__dirname, "data", "warnings.json");
const load = () => { try { return JSON.parse(fs.readFileSync(DB, "utf8")); } catch { return {}; } };
const save = (d) => { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(d, null, 2)); };

const code = (t) => `\`${String(t).replace(/`/g, "'").slice(0, 900) || "-"}\``;
const wib = (ms) => new Date(ms).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "full", timeStyle: "short" }) + " WIB";
const durasi = (ms) => {
  const m = Math.max(1, Math.round(ms / 60000));
  return [[Math.floor(m / 1440), "hari"], [Math.floor(m / 60) % 24, "jam"], [m % 60, "menit"]]
    .filter(([n]) => n).map(([n, u]) => `${n} ${u}`).join(" ");
};

const akhiran = (jenis) => CHANNELS[jenis].slice(CHANNELS[jenis].indexOf("┆"));

async function kirim(guild, jenis, warna, judul, isi, penutup) {
  const ch = guild.channels.cache.find((c) => c.isTextBased() && c.name.endsWith(akhiran(jenis)));
  if (!ch) return console.warn(`Channel ${CHANNELS[jenis]} belum ada, jalankan !setuplog`);
  const embed = new EmbedBuilder().setColor(warna).setTitle(judul).setTimestamp()
    .setDescription(`${isi}\n━━━━━━━━━━━━━━━━━━━━\n🧊 **FROSTLINE SECURITY**\n${penutup}`);
  // Foto profil member yang bersangkutan (mention pertama di isi log)
  const id = /<@!?(\d+)>/.exec(isi)?.[1];
  const user = id && (await guild.client.users.fetch(id).catch(() => null));
  if (user) embed.setThumbnail(user.displayAvatarURL({ size: 256 }));
  await ch.send({ embeds: [embed] }).catch(console.error);
}

const P = PermissionsBitField.Flags;
const perintah = (name, description, izin, opsi) => ({
  name, description, options: opsi, defaultMemberPermissions: izin, dmPermission: false,
});
const opsiMember = { type: ApplicationCommandOptionType.User, name: "member", description: "Siapa?", required: true };
const opsiAlasan = { type: ApplicationCommandOptionType.String, name: "alasan", description: "Alasannya", required: true, maxLength: 400 };
const PERINTAH = [
  perintah("timeout", "Timeout member", P.ModerateMembers, [opsiMember,
    { type: ApplicationCommandOptionType.Integer, name: "menit", description: "Durasi dalam menit", required: true, minValue: 1, maxValue: 40320 },
    opsiAlasan]),
  perintah("untimeout", "Cabut timeout", P.ModerateMembers, [opsiMember, opsiAlasan]),
  perintah("banned", "Ban member", P.BanMembers, [opsiMember, opsiAlasan]),
  perintah("unbanned", "Cabut ban", P.BanMembers, [
    { type: ApplicationCommandOptionType.String, name: "user_id", description: "ID user yang di-ban", required: true }, opsiAlasan]),
];

// Daftar timeout yang sedang berjalan, disimpan di file biar aman kalau bot restart
const DB_TIMEOUT = path.join(__dirname, "data", "timeouts.json");
const loadTimeout = () => { try { return JSON.parse(fs.readFileSync(DB_TIMEOUT, "utf8")); } catch { return {}; } };
function catatTimeout(key, sampai) {
  const d = loadTimeout();
  if (sampai) d[key] = sampai; else delete d[key];
  fs.mkdirSync(path.dirname(DB_TIMEOUT), { recursive: true });
  fs.writeFileSync(DB_TIMEOUT, JSON.stringify(d, null, 2));
}

module.exports = (client) => {
  setInterval(async () => {
    if (!client.isReady()) return;
    for (const [key, sampai] of Object.entries(loadTimeout())) {
      if (sampai > Date.now()) continue;
      catatTimeout(key);
      const [guildId, userId] = key.split("_");
      const guild = client.guilds.cache.get(guildId);
      if (!guild) continue;
      await kirim(guild, "untimeout", "#2ECC71", "🔓 TIMEOUT REMOVED",
        `Masa hukuman timeout terhadap anggota berikut telah berakhir.\n\n👤 **Member**\n<@${userId}>\n\n🛡️ **Dicabut Oleh**\nOtomatis oleh sistem\n\n📝 **Alasan Pencabutan**\n\`Durasi timeout sudah habis\``,
        "Fair moderation, better community.");
    }
  }, 30 * 1000);

  client.once("ready", async () => {
    for (const guild of client.guilds.cache.values()) {
      for (const p of PERINTAH) await guild.commands.create(p).catch(console.error);
    }
  });

  client.on("interactionCreate", async (i) => {
    if (!i.isChatInputCommand() || !PERINTAH.some((p) => p.name === i.commandName)) return;
    const balas = (content) => i.editReply(content).catch(console.error);
    try {
      await i.deferReply({ ephemeral: true });
      const alasan = `${i.options.getString("alasan")} | oleh:${i.user.id}`;

      if (i.commandName === "unbanned") {
        await i.guild.members.unban(i.options.getString("user_id").trim(), alasan);
        return balas("✅ Ban dicabut.");
      }

      const user = i.options.getUser("member");
      const target = await i.guild.members.fetch(user.id).catch(() => null);
      if (user.id === i.user.id) return balas("❌ Tidak bisa ke diri sendiri.");
      if (target && i.guild.ownerId !== i.user.id && target.roles.highest.comparePositionTo(i.member.roles.highest) >= 0) {
        return balas("❌ Role orang itu setara atau di atas kamu.");
      }

      if (i.commandName === "banned") {
        await i.guild.members.ban(user.id, { reason: alasan });
        return balas("✅ Member di-ban.");
      }
      if (!target) return balas("❌ Orang itu tidak ada di server.");
      const menit = i.commandName === "timeout" ? i.options.getInteger("menit") : null;
      await target.timeout(menit && menit * 60000, alasan);
      return balas(menit ? "✅ Member di-timeout." : "✅ Timeout dicabut.");
    } catch (err) {
      console.error(err);
      await balas("❌ Gagal. Cek izin bot, posisi role bot, atau ID-nya.");
    }
  });

  // Timeout / ban / unban, baik manual maupun lewat bot
  client.on("guildAuditLogEntryCreate", async (entry, guild) => {
    const user = `<@${entry.targetId}>`;
    // Kalau lewat command, yang tercatat eksekutornya bot; ambil moderator asli dari alasan
    const tag = entry.executorId === client.user.id && /^(.*) \| oleh:(\d+)$/s.exec(entry.reason || "");
    const mod = `<@${tag ? tag[2] : entry.executorId}>`;
    const alasan = code((tag ? tag[1] : entry.reason) || "Tidak ada alasan");

    if (entry.action === AuditLogEvent.MemberUpdate) {
      const c = entry.changes.find((x) => x.key === "communication_disabled_until");
      if (!c) return;
      const sampai = c.new ? Date.parse(c.new) : 0;
      catatTimeout(`${guild.id}_${entry.targetId}`, sampai > Date.now() ? sampai : 0);
      if (sampai > Date.now()) {
        await kirim(guild, "timeout", "#F39C12", "🔒 MEMBER TIMEOUT",
          `Seorang anggota telah dikenakan tindakan **TIMEOUT** di server **FROSTLINE**.\n\n👤 **Member**\n${user}\n\n🛡️ **Dieksekusi Oleh**\n${mod}\n\n⏱️ **Durasi Timeout**\n${code(durasi(sampai - entry.createdTimestamp))}\n\n📝 **Alasan Hukuman**\n${alasan}\n\n🔓 **Timeout Berakhir**\n${code(wib(sampai))}`,
          "Maintaining order and protecting our community.");
      } else if (c.old) {
        await kirim(guild, "untimeout", "#2ECC71", "🔓 TIMEOUT REMOVED",
          `Hukuman timeout terhadap anggota berikut telah dicabut oleh tim moderasi Frostline.\n\n👤 **Member**\n${user}\n\n🛡️ **Dicabut Oleh**\n${mod}\n\n📝 **Alasan Pencabutan**\n${alasan}`,
          "Fair moderation, better community.");
      }
    } else if (entry.action === AuditLogEvent.MemberBanAdd) {
      catatTimeout(`${guild.id}_${entry.targetId}`);
      await kirim(guild, "ban", "#C0392B", "⛔ MEMBER BANNED",
        `Seorang anggota telah **DIBLOKIR** dari server **FROSTLINE** akibat pelanggaran terhadap peraturan komunitas.\n\n👤 **Member**\n${user}\n\n🛡️ **Dieksekusi Oleh**\n${mod}\n\n📝 **Alasan Hukuman**\n${alasan}\n\n📌 **Status**\n\`Bisa di unbanned jika mengajukan banding\``,
        "Protecting the community, enforcing the rules.");
    } else if (entry.action === AuditLogEvent.MemberBanRemove) {
      await kirim(guild, "unban", "#2ECC71", "🔓 MEMBER UNBANNED",
        `Akses anggota berikut ke server **FROSTLINE** telah dipulihkan. Hukuman ban resmi dicabut oleh tim moderasi.\n\n👤 **Member**\n${user}\n\n🛡️ **Dibebaskan Oleh**\n${mod}\n\n📝 **Alasan Pencabutan**\n${alasan}\n\n📌 **Status**\n\`BAN LIFTED\``,
        "Every action is reviewed. Every decision matters.");
    }
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.guild || !message.member) return;
    const admin = message.member.permissions.has(PermissionsBitField.Flags.Administrator);

    if (message.content.trim().toLowerCase() === "!setuplog") {
      if (!admin) return message.reply("❌ Cuma Administrator yang boleh jalankan command ini.");
      try {
        for (const name of Object.values(CHANNELS)) {
          if (message.guild.channels.cache.some((c) => c.name.endsWith(name.slice(name.indexOf("┆"))))) continue;
          await message.guild.channels.create({
            name,
            type: ChannelType.GuildText,
            permissionOverwrites: [
              { id: message.guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
              { id: client.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.EmbedLinks] },
            ],
          });
        }
        return message.reply("✅ Channel log siap.");
      } catch (err) {
        console.error(err);
        return message.reply("❌ Gagal bikin channel. Cek permission bot.");
      }
    }

    if (admin) return; // admin tidak kena automod
    const kata = message.content.toLowerCase().split(/[^a-z]+/);
    const kena = KATA_TERLARANG.find((k) => kata.includes(k));
    if (!kena) return;

    const db = load();
    const key = `${message.guild.id}_${message.author.id}`;
    const count = (db[key] || 0) + 1;
    db[key] = count >= 3 ? 0 : count;
    save(db);

    const tindakan = [];
    try { await message.delete(); tindakan.push("Pesan dihapus"); }
    catch { tindakan.push("Gagal hapus pesan"); }
    if (count >= 3) {
      try {
        await message.member.timeout(TIMEOUT_AUTOMOD_MENIT * 60000, "Automod: 3x peringatan toxic");
        tindakan.push(`Timeout ${TIMEOUT_AUTOMOD_MENIT} menit`);
      } catch { tindakan.push("Gagal timeout"); }
    } else tindakan.push("Peringatan");

    await kirim(message.guild, "automod", "#E74C3C", "🚨 AUTOMOD ALERT",
      `**ANTI-TOXIC SYSTEM**\nSistem keamanan Frostline mendeteksi aktivitas yang melanggar ketentuan komunitas.\n\n👤 **Pelanggar**\n${message.author} (${code(message.author.id)})\n\n📍 **Channel**\n${code("#" + message.channel.name)}\n\n⚠️ **Jenis Pelanggaran**\n\`Kata kasar / toxic\`\n\n🔢 **Jumlah Peringatan**\n\`WARNING #${count}/3\`\n\n⚡ **Tindakan Sistem**\n${code(tindakan.join(", "))}\n\n💬 **Konten Pesan**\n${code(message.content)}\n\n🔍 **Detail Pelanggaran**\n${code(`Terdeteksi kata terlarang: ${kena}`)}`,
      "Automated protection for a safer community.");
  });
};
