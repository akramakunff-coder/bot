// Fitur keramaian: XP dari chat, /mabar, dan tebak kata
const { ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const db = require("./db.js");
const panels = require("./rolebuttons.js");

const GAMES = panels.find((p) => p.key === "game").roles;
const KATA = [
  ["salju", "Putih, dingin, turun dari langit"],
  ["karaoke", "Nyanyi diiringi musik dan teks"],
  ["mabar", "Main game rame-rame"],
  ["pelangi", "Muncul setelah hujan"],
  ["rendang", "Masakan daging khas Minang"],
  ["komodo", "Kadal raksasa asli Indonesia"],
  ["angklung", "Alat musik bambu yang digoyang"],
  ["borobudur", "Candi Buddha di Magelang"],
];

function tambahXP(guildId, userId, xp) {
  const u = db.getUser(guildId, userId);
  return db.updateUser(guildId, userId, { xp: u.xp + xp });
}
const acak = (w) => w.split("").sort(() => Math.random() - 0.5).join("");

module.exports = (client) => {
  const jedaXP = new Map();
  const jedaMabar = new Map();
  const tebakan = new Map(); // channelId -> jawaban

  client.on("messageCreate", async (m) => {
    if (m.author.bot || !m.guild) return;
    const isi = m.content.trim().toLowerCase();

    // Galeri: tiap kiriman foto/video dibuatkan thread komentar
    const media = m.attachments.some((a) => /^(image|video)\//.test(a.contentType || ""));
    if (media && m.channel.parent?.name.toUpperCase().includes("GALERI")) {
      m.startThread({ name: `💬 Komentar ${m.member?.displayName || m.author.username}`.slice(0, 100), autoArchiveDuration: 1440 })
        .catch((err) => console.error("Gagal bikin thread galeri:", err.message));
    }

    if (isi === "!tebak") {
      if (tebakan.has(m.channel.id)) return m.reply("Masih ada tebakan yang belum terjawab.");
      const [kata, petunjuk] = KATA[Math.floor(Math.random() * KATA.length)];
      tebakan.set(m.channel.id, kata);
      setTimeout(() => {
        if (tebakan.get(m.channel.id) !== kata) return;
        tebakan.delete(m.channel.id);
        m.channel.send(`⌛ Waktu habis! Jawabannya **${kata}**.`).catch(console.error);
      }, 60 * 1000);
      return m.channel.send(`🧩 **Tebak Kata** (60 detik)\nHuruf acak: \`${acak(kata)}\`\nPetunjuk: ${petunjuk}`);
    }

    if (tebakan.get(m.channel.id) === isi) {
      tebakan.delete(m.channel.id);
      tambahXP(m.guild.id, m.author.id, 25);
      return m.reply("🎉 Benar! Kamu dapat **25 XP**.");
    }

    // XP chat: 2-5 XP, maksimal sekali per menit
    if (isi.startsWith("!") || isi.length < 3) return;
    const key = `${m.guild.id}_${m.author.id}`;
    if (Date.now() - (jedaXP.get(key) || 0) < 60 * 1000) return;
    jedaXP.set(key, Date.now());
    tambahXP(m.guild.id, m.author.id, 2 + Math.floor(Math.random() * 4));
  });

  client.once("ready", async () => {
    const perintah = {
      name: "mabar",
      description: "Cari teman main",
      dmPermission: false,
      options: [
        { type: ApplicationCommandOptionType.String, name: "game", description: "Game apa?", required: true,
          choices: GAMES.map((g) => ({ name: g.label, value: g.roleName })) },
        { type: ApplicationCommandOptionType.Integer, name: "slot", description: "Butuh berapa orang?", required: true, minValue: 1, maxValue: 20 },
        { type: ApplicationCommandOptionType.String, name: "catatan", description: "Misal: rank, jam 8 malam", maxLength: 200 },
      ],
    };
    for (const guild of client.guilds.cache.values()) await guild.commands.create(perintah).catch(console.error);
  });

  const lobi = new Map(); // messageId -> data mabar
  const tampil = (d) => ({
    embeds: [new EmbedBuilder().setColor("#5DADE2").setTitle(`🎮 Mabar ${d.game}`)
      .setDescription(`Host: <@${d.host}>\nCatatan: ${d.catatan}\n\n**Ikut (${d.ikut.size}/${d.slot})**\n${[...d.ikut].map((id) => `<@${id}>`).join("\n") || "Belum ada"}`)],
    components: [new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("mabar_ikut").setLabel("Ikut / Batal").setStyle(ButtonStyle.Success))],
  });

  client.on("interactionCreate", async (i) => {
    try {
      if (i.isChatInputCommand() && i.commandName === "mabar") {
        if (Date.now() - (jedaMabar.get(i.user.id) || 0) < 5 * 60 * 1000) {
          return i.reply({ content: "⏳ Tunggu 5 menit sebelum bikin mabar lagi.", ephemeral: true });
        }
        jedaMabar.set(i.user.id, Date.now());
        const nama = i.options.getString("game");
        const role = i.guild.roles.cache.find((r) => r.name === nama);
        const d = { game: nama, host: i.user.id, slot: i.options.getInteger("slot"),
          catatan: i.options.getString("catatan") || "-", ikut: new Set() };
        const msg = await i.reply({
          ...tampil(d),
          content: role ? `${role}` : undefined,
          allowedMentions: { roles: role ? [role.id] : [] },
          fetchReply: true,
        });
        lobi.set(msg.id, d);
      } else if (i.isButton() && i.customId === "mabar_ikut") {
        const d = lobi.get(i.message.id);
        if (!d) return i.reply({ content: "Mabar ini sudah kedaluwarsa.", ephemeral: true });
        if (i.user.id === d.host) return i.reply({ content: "Kamu host-nya.", ephemeral: true });
        if (d.ikut.has(i.user.id)) d.ikut.delete(i.user.id);
        else if (d.ikut.size >= d.slot) return i.reply({ content: "Slot sudah penuh.", ephemeral: true });
        else d.ikut.add(i.user.id);
        await i.update(tampil(d));
      }
    } catch (err) {
      console.error(err);
    }
  });
};
