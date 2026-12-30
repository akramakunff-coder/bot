// Panel tiket FROSTLINE
const fs = require("fs");
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, EmbedBuilder,
  PermissionsBitField } = require("discord.js");

// ====== EDIT DI SINI ======
const ROLE_STAFF = ["🔱 HEAD ADMIN", "⚔️ SENIOR ADMIN", "🛡️ ADMIN", "🔨 HEAD MODERATOR",
  "🧱 SENIOR MOD", "🔧 MODERATOR", "🆘 SUPPORT TEAM"];
const DB = path.join(__dirname, "data", "tiket.json");
const JENIS = {
  request: { label: "Request", emoji: "📩", judul: "📩 REQUEST TICKET", teks: `Terima kasih telah mengajukan request kepada Frostline!
Silakan jelaskan permintaan yang ingin kamu ajukan secara lengkap dan terperinci agar tim staff dapat memahami serta mempertimbangkannya.
Mohon sertakan:
• Request yang ingin diajukan.
• Alasan atau tujuan request.
• Informasi tambahan jika diperlukan.

Staff akan meninjau request kamu secepatnya.` },
  report: { label: "Report", emoji: "🚨", judul: "🚨 REPORT TICKET", teks: `Gunakan tiket ini untuk melaporkan tindakan, perilaku, atau kejadian yang melanggar peraturan Frostline.
Silakan sampaikan laporan dengan jelas dan sertakan bukti pendukung jika tersedia.
Mohon sertakan:
• Nama atau ID pihak yang dilaporkan.
• Kronologi kejadian.
• Bukti berupa screenshot atau rekaman jika tersedia.

Setiap laporan akan ditinjau oleh tim staff secara serius dan rahasia.` },
  feedback: { label: "FeedBack", emoji: "⭐", judul: "⭐ FEEDBACK TICKET", teks: `Kami menghargai setiap pendapat dan penilaian dari warga Frostline!
Gunakan tiket ini untuk menyampaikan pengalaman, kritik, maupun tanggapan terhadap pelayanan dan kegiatan komunitas.
Silakan sampaikan feedback secara jujur, jelas, dan sopan agar dapat menjadi bahan evaluasi bagi kami.
Setiap masukan akan kami perhatikan demi meningkatkan kualitas Frostline.` },
  suggestions: { label: "Suggestions", emoji: "💡", judul: "💡 SUGGESTIONS TICKET", teks: `Punya ide menarik untuk mengembangkan Frostline?
Kami selalu terbuka terhadap gagasan dan inovasi baru dari seluruh warga.
Silakan jelaskan:
• Ide atau saran yang ingin disampaikan.
• Tujuan dan manfaat dari ide tersebut.
• Cara penerapan jika memiliki gambaran.

Setiap saran akan dipertimbangkan sebagai bagian dari perkembangan Frostline.` },
  lainnya: { label: "Keperluan-Lainnya", emoji: "📋", judul: "📋 GENERAL INQUIRY TICKET", teks: `Apakah keperluanmu tidak termasuk dalam kategori tiket lainnya?
Tenang, kamu dapat menggunakan tiket ini untuk menyampaikan pertanyaan, kebutuhan, atau keperluan lain yang membutuhkan bantuan tim staff.
Silakan jelaskan maksud dan tujuanmu secara lengkap agar kami dapat memberikan bantuan yang tepat.
Tim staff Frostline siap membantu!` },
};

// Nomor urut per jenis tiket, tidak diulang walau tiket lama sudah dihapus
function nomorBaru(guildId, id) {
  const d = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, "utf8")) : {};
  const key = `${guildId}_${id}`;
  d[key] = (d[key] || 0) + 1;
  fs.mkdirSync(path.dirname(DB), { recursive: true });
  fs.writeFileSync(DB, JSON.stringify(d));
  return String(d[key]).padStart(4, "0");
}
// ==========================

const F = PermissionsBitField.Flags;
const AKSES = [F.ViewChannel, F.SendMessages, F.ReadMessageHistory, F.AttachFiles, F.EmbedLinks];

const PANEL = `Selamat datang di Frostline Ticket Center!
Kami menyediakan layanan tiket untuk membantu setiap warga Frostline dalam berbagai keperluan, mulai dari bantuan hingga urusan lainnya yang membutuhkan penanganan staff.
Silakan pilih jenis tiket yang ingin kamu buka. Tim staff kami siap membantu dan memberikan pelayanan terbaik.

📌 **KETENTUAN TIKET**
• Pilih jenis tiket sesuai dengan keperluanmu.
• Jelaskan tujuan pembukaan tiket secara jelas.
• Gunakan bahasa yang sopan dan mudah dipahami.
• Hindari spam atau penyalahgunaan sistem tiket.
• Tunggu hingga staff memberikan respons.

Sampaikan keperluanmu, kami siap membantu!

🧊 **FROSTLINE COMMUNITY**
One Community, One Identity.`;

const staffRoles = (g) => g.roles.cache.filter((r) => ROLE_STAFF.includes(r.name));
const privat = (g, extra = []) => [
  { id: g.roles.everyone.id, deny: [F.ViewChannel] },
  { id: g.client.user.id, allow: [...AKSES, F.ManageChannels] },
  ...staffRoles(g).map((r) => ({ id: r.id, allow: AKSES })),
  ...extra,
];

module.exports = (client) => {
  const proses = new Set();

  client.on("messageCreate", async (m) => {
    if (!m.guild || m.content.trim().toLowerCase() !== "!panelticket") return;
    if (!m.member?.permissions.has(F.Administrator)) return;
    const tombol = Object.entries(JENIS).map(([id, j]) => new ButtonBuilder()
      .setCustomId(`tiket_pilih_${id}`).setLabel(j.label).setEmoji(j.emoji).setStyle(ButtonStyle.Secondary));
    await m.channel.send({
      embeds: [new EmbedBuilder().setColor("#5DADE2").setTitle("🎫 FROSTLINE TICKET CENTER").setDescription(PANEL)],
      components: [new ActionRowBuilder().addComponents(tombol)],
    }).catch(console.error);
  });

  client.on("interactionCreate", async (i) => {
    if (!i.customId?.startsWith("tiket_")) return;
    try {
      const [, aksi, id] = i.customId.split("_");
      const punyaTiket = () => i.guild.channels.cache.find((c) => c.topic === `tiket:${i.user.id}`);

      if (aksi === "pilih") {
        const j = JENIS[id];
        await i.deferReply({ ephemeral: true });
        const balas = (content) => i.editReply(content);
        const ada = punyaTiket();
        if (ada) return balas(`Kamu masih punya tiket terbuka: ${ada}`);
        if (proses.has(i.user.id)) return balas("⏳ Tiket kamu sedang dibuat.");
        proses.add(i.user.id);
        try {
          const g = i.guild;
          const ch = await g.channels.create({
            name: `${j.emoji}┆${j.label.toLowerCase()}-${nomorBaru(g.id, id)}`,
            type: ChannelType.GuildText,
            parent: i.channel.parentId, // kategori yang sama dengan panel
            topic: `tiket:${i.user.id}`,
            permissionOverwrites: privat(g, [{ id: i.user.id, allow: AKSES }]),
          });
          await ch.send({
            content: `${i.user} ${staffRoles(g).map((r) => `${r}`).join(" ")}`,
            embeds: [new EmbedBuilder().setColor("#5DADE2").setTitle(j.judul).setDescription(j.teks)],
            components: [new ActionRowBuilder().addComponents(new ButtonBuilder()
              .setCustomId("tiket_tutup").setLabel("Tutup Tiket").setEmoji("🔒").setStyle(ButtonStyle.Danger))],
            allowedMentions: { users: [i.user.id], roles: staffRoles(g).map((r) => r.id) },
          });
          return balas(`✅ Tiket kamu dibuat: ${ch}`);
        } finally {
          proses.delete(i.user.id);
        }
      }

      if (aksi === "tutup") {
        const pemilik = i.channel.topic?.split(":")[1];
        const staff = i.member.permissions.has(F.Administrator) || i.member.roles.cache.some((r) => ROLE_STAFF.includes(r.name));
        if (i.user.id !== pemilik && !staff) return i.reply({ content: "❌ Hanya pembuat tiket atau staff.", ephemeral: true });
        await i.reply("🔒 Tiket ditutup, channel dihapus dalam 5 detik.");
        setTimeout(() => i.channel.delete().catch(console.error), 5000);
      }
    } catch (e) {
      console.error(e);
      const pesan = "❌ Gagal. Cek izin bot.";
      if (i.deferred || i.replied) await i.followUp({ content: pesan, ephemeral: true }).catch(() => {});
      else await i.reply({ content: pesan, ephemeral: true }).catch(() => {});
    }
  });
};
