// Kartu Identitas Warga (KIW) FROSTLINE
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
const { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, ChannelType, EmbedBuilder,
  ModalBuilder, PermissionsBitField, TextInputBuilder, TextInputStyle } = require("discord.js");

const CH_DAFTAR = "├─・📝┆registrasi-warga";
const CH_KARTU = "╰─・🪪┆kartu-identitas";
const ROLE_BARU = { name: "🆕 NEW MEMBER", color: "#BDC3C7" };
const ROLE_WARGA = { name: "🏡 WARGA", color: "#5DADE2" };
const DB = path.join(__dirname, "data", "kiw.json");
const GARIS = "━━━━━━━━━━━━━━━━━━━━";

const load = () => (fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, "utf8")) : {});
const save = (d) => { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(d, null, 2)); };
const cariChannel = (g, nama) => g.channels.cache.find((c) => c.isTextBased() && c.name.endsWith(nama.slice(nama.indexOf("┆"))));

async function pastikanRole(guild, { name, color }) {
  return guild.roles.cache.find((r) => r.name === name) || guild.roles.create({ name, color });
}

async function gambarKartu(d, avatarURL) {
  const c = createCanvas(1000, 600);
  const x = c.getContext("2d");
  const bg = x.createLinearGradient(0, 0, 1000, 600);
  bg.addColorStop(0, "#e8f7ff"); bg.addColorStop(1, "#a9d8f5");
  x.fillStyle = bg; x.fillRect(0, 0, 1000, 600);
  x.fillStyle = "#12466b"; x.fillRect(0, 0, 1000, 120);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "bold 40px sans-serif"; x.fillText("KARTU IDENTITAS WARGA", 500, 58);
  x.font = "24px sans-serif"; x.fillText("FROSTLINE COMMUNITY", 500, 96);

  // Foto
  x.fillStyle = "#ffffff"; x.fillRect(710, 160, 240, 240);
  const foto = avatarURL && (await loadImage(avatarURL).catch(() => null));
  if (foto) x.drawImage(foto, 720, 170, 220, 220);
  else {
    x.fillStyle = "#8fb8d4";
    x.beginPath(); x.arc(830, 250, 48, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(830, 390, 85, Math.PI, 0); x.fill();
  }

  x.textAlign = "left"; x.fillStyle = "#0d2f47";
  x.font = "bold 34px sans-serif"; x.fillText(d.nomor, 50, 180);
  const baris = [["Nama", d.nama], ["Umur", d.umur], ["Domisili", d.domisili], ["Hobi", d.hobi], ["Cita-cita", d.cita]];
  baris.forEach(([label, isi], i) => {
    const y = 250 + i * 58;
    x.font = "bold 26px sans-serif"; x.fillText(label, 50, y);
    x.font = "26px sans-serif"; x.fillText(":", 210, y);
    let t = String(isi);
    while (t.length > 1 && x.measureText(t).width > 440) t = t.slice(0, -2) + "…";
    x.fillText(t, 235, y);
  });
  x.textAlign = "center"; x.font = "20px sans-serif";
  x.fillText("Diterbitkan", 830, 450); x.fillText(d.tanggal, 830, 478);
  x.fillStyle = "#12466b"; x.fillRect(0, 545, 1000, 55);
  x.fillStyle = "#ffffff"; x.fillText("One Community, One Identity.", 500, 580);
  return c.toBuffer("image/png");
}

const PANEL = `Selamat datang di layanan Kartu Identitas Warga (KIW) Frostline!
KIW merupakan kartu identitas digital yang berfungsi sebagai tanda pengenal resmi bagi setiap anggota komunitas Frostline. Melalui kartu ini, setiap warga dapat memiliki identitas tersendiri sebagai bagian dari keluarga besar Frostline.

📌 **KETENTUAN**
1. Pendaftaran terbuka untuk seluruh anggota Frostline.
2. Pastikan data yang diberikan benar dan sesuai.
3. Setiap anggota hanya diperbolehkan memiliki satu KIW.
4. Jangan mencantumkan informasi pribadi yang bersifat sensitif.
5. Tunggu proses penerbitan kartu setelah pendaftaran selesai.

📝 **PENDAFTARAN KIW**
Silakan tekan tombol pendaftaran di bawah untuk mengisi data diri dan mengajukan pembuatan kartu identitas warga.
Kenali identitasmu, tunjukkan bagianmu dari Frostline!
🧊 **FROSTLINE COMMUNITY**
One Community, One Identity.`;

const ISIAN = [["nama", "Nama", 30], ["umur", "Umur", 2], ["domisili", "Domisili (kota/provinsi saja)", 30],
  ["hobi", "Hobi", 40], ["cita", "Cita-cita", 40]];

module.exports = (client) => {
  const proses = new Set();

  client.on("guildMemberAdd", async (m) => {
    if (m.user.bot) return;
    try { await m.roles.add(await pastikanRole(m.guild, ROLE_BARU)); } catch (e) { console.error(e.message); }
  });

  client.on("messageCreate", async (m) => {
    if (!m.guild || m.content.trim().toLowerCase() !== "!panelktp") return;
    if (!m.member?.permissions.has(PermissionsBitField.Flags.Administrator)) return;
    try {
      await pastikanRole(m.guild, ROLE_BARU);
      await pastikanRole(m.guild, ROLE_WARGA);
      const ch = {};
      for (const nama of [CH_DAFTAR, CH_KARTU]) {
        ch[nama] = cariChannel(m.guild, nama) || (await m.guild.channels.create({ name: nama, type: ChannelType.GuildText }));
      }
      const contoh = await gambarKartu({ nomor: "KIW-0000 (CONTOH)", nama: "Budi Frost", umur: "20",
        domisili: "Jawa Barat", hobi: "Mabar", cita: "Pro Player", tanggal: "1 Januari 2027" });
      await ch[CH_DAFTAR].send({
        embeds: [new EmbedBuilder().setColor("#5DADE2").setTitle("🪪 KARTU IDENTITAS WARGA (KIW)")
          .setDescription(PANEL).setImage("attachment://contoh.png")],
        files: [new AttachmentBuilder(contoh, { name: "contoh.png" })],
        components: [new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("kiw_daftar").setLabel("📝 Daftar KIW").setStyle(ButtonStyle.Primary))],
      });
      await m.reply("✅ Panel KIW sudah dikirim.");
    } catch (e) {
      console.error(e);
      await m.reply("❌ Gagal. Cek izin bot.");
    }
  });

  client.on("interactionCreate", async (i) => {
    try {
      const sudah = () => load()[`${i.guildId}_${i.user.id}`];
      if (i.isButton() && i.customId === "kiw_daftar") {
        if (sudah()) return i.reply({ content: `Kamu sudah punya KIW: **${sudah()}**.`, ephemeral: true });
        const modal = new ModalBuilder().setCustomId("kiw_form").setTitle("Pendaftaran KIW");
        modal.addComponents(ISIAN.map(([id, label, max]) => new ActionRowBuilder().addComponents(
          new TextInputBuilder().setCustomId(id).setLabel(label).setMaxLength(max)
            .setStyle(TextInputStyle.Short).setRequired(true))));
        return i.showModal(modal);
      }
      if (!i.isModalSubmit() || i.customId !== "kiw_form") return;
      await i.deferReply({ ephemeral: true });
      const key = `${i.guildId}_${i.user.id}`;
      if (sudah() || proses.has(key)) return i.editReply("Kamu sudah mendaftar.");
      const d = Object.fromEntries(ISIAN.map(([id]) => [id, i.fields.getTextInputValue(id).replace(/[`@<>*_~|\n]/g, "").trim() || "-"]));
      if (!/^\d{2}$/.test(d.umur) || Number(d.umur) < 13) return i.editReply("❌ Umur harus angka, minimal 13. Silakan daftar ulang.");
      const ch = cariChannel(i.guild, CH_KARTU);
      if (!ch) return i.editReply("❌ Channel kartu identitas belum ada.");

      proses.add(key);
      try {
        const data = load();
        data.terakhir = (data.terakhir || 0) + 1; // nomor langsung dipesan biar tidak kembar
        save(data);
        d.nomor = `KIW-${String(data.terakhir).padStart(4, "0")}`;
        d.tanggal = new Date().toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" });
        const png = await gambarKartu(d, i.user.displayAvatarURL({ extension: "png", size: 256 }));
        const warga = await pastikanRole(i.guild, ROLE_WARGA);
        const teks = `🎉 Selamat, ${i.user}! Kartu Identitas Warga kamu telah berhasil diterbitkan. Identitasmu kini resmi tercatat sebagai bagian dari keluarga besar Frostline!
🪪 **KARTU IDENTITAS WARGA • FROSTLINE**
[👤] Pemilik: ${i.user}
[🆔] Nomor KIW: \`${d.nomor}\`
[📅] Tanggal Penerbitan: \`${d.tanggal}\`
${GARIS}
[👤] Nama: ${d.nama}
[🎂] Umur: ${d.umur}
[📍] Domisili: ${d.domisili}
[🎮] Hobi: ${d.hobi}
[✨] Cita-cita: ${d.cita}
${GARIS}
🎊 **SELAMAT DATANG, WARGA FROSTLINE!**
Pendaftaranmu telah selesai dan role ${warga} telah diberikan sebagai tanda keanggotaanmu.
Terima kasih telah menjadi bagian dari Frostline. Semoga betah dan ikut meramaikan komunitas ini!
🧊 **FROSTLINE COMMUNITY**
One Community, One Identity.`;
        await ch.send({
          content: `${i.user}`,
          embeds: [new EmbedBuilder().setColor("#5DADE2").setDescription(teks).setImage("attachment://kiw.png")],
          files: [new AttachmentBuilder(png, { name: "kiw.png" })],
          allowedMentions: { users: [i.user.id] },
        });
        const baru = load();
        baru[key] = d.nomor;
        save(baru);

        let catatan = "";
        try {
          const member = await i.guild.members.fetch(i.user.id);
          await member.roles.add(warga);
          const lama = i.guild.roles.cache.find((r) => r.name === ROLE_BARU.name);
          if (lama) await member.roles.remove(lama);
        } catch { catatan = "\n⚠️ Role gagal diatur, hubungi admin."; }
        await i.editReply(`✅ KIW kamu terbit di ${ch}.${catatan}`);
      } finally {
        proses.delete(key);
      }
    } catch (e) {
      console.error(e);
      if (i.deferred) await i.editReply("❌ Gagal membuat KIW.").catch(() => {});
    }
  });
};
module.exports.gambarKartu = gambarKartu;
