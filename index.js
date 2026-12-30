// ===============================================
//   Discord Setup Bot - bikin category & channel
// ===============================================
// Cara pakai:
// 1. Ketik  !setup   di server (harus Administrator)
// 2. Bot akan otomatis bikin semua category & channel
//    yang sudah kamu atur di file structure.js
// ===============================================

const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  ChannelType,
  AttachmentBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  Partials,
} = require("discord.js");
const { createCanvas, loadImage, GlobalFonts } = require("@napi-rs/canvas");
require("dotenv").config();

const serverStructure = require("./structure.js");
const roleStructure = require("./roles.js");
const rolePanels = require("./rolebuttons.js");
const db = require("./db.js");
const karaoke = require("./karaoke.js");
const gallery = require("./gallery.js");
// Minta balasan dari AI buat curhatan, lewat OpenRouter (openrouter.ai).
// Kalau OPENROUTER_API_KEY nggak diisi di .env, fitur ini otomatis
// dilewati (nggak bikin bot error).
async function getAIReply(curhatText) {
  if (!process.env.OPENROUTER_API_KEY) return null;
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "anthropic/claude-3.5-haiku",
        max_tokens: 300,
        messages: [
          {
            role: "system",
            content:
              "Kamu adalah pendengar anonim yang hangat dan suportif di server Discord bernama Frostline. " +
              "Balas curhatan warga singkat saja (maksimal 4-5 kalimat), pakai Bahasa Indonesia yang santai dan empatik. " +
              "Jangan menghakimi, jangan sok jadi psikolog profesional, dan jangan kasih diagnosis apa pun. " +
              "Kalau curhatannya menyangkut keselamatan diri (menyakiti diri sendiri, putus asa berat, atau bunuh diri), " +
              "tetap validasi perasaannya tapi dengan lembut dorong dia buat cerita ke orang yang dipercaya atau layanan " +
              "profesional/hotline kesehatan jiwa, jangan diabaikan.",
          },
          { role: "user", content: curhatText },
        ],
      }),
    });
    const data = await response.json();
    return data?.choices?.[0]?.message?.content || null;
  } catch (err) {
    console.error("Gagal ambil balasan AI buat curhat:", err);
    return null;
  }
}

// Bikin 1 baris tombol "Curhat Yuk" + "Balas" yang dipasang di SETIAP
// pesan curhat/balasan, biar orang nggak perlu nyari-nyari ke atas:
// mulai curhat baru atau balas bisa langsung dari pesan mana aja.
// originalId = id pesan curhat ASLI (buat nentuin thread balasannya).
function buildCurhatButtons(originalId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("curhat_open")
      .setLabel("Curhat Yuk")
      .setEmoji("💬")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`curhat_reply::${originalId}`)
      .setLabel("Balas")
      .setEmoji("🗨️")
      .setStyle(ButtonStyle.Secondary)
  );
}

// Coba kunci channel curhat biar member nggak bisa ketik teks langsung
// (cuma bisa lewat tombol/modal), tapi bot tetap bisa posting.
// Kalau bot nggak punya izin buat atur ini, dilewati aja (nggak fatal).
async function tryLockCurhatChannel(guild, channel) {
  try {
    await channel.permissionOverwrites.edit(guild.roles.everyone, {
      SendMessages: false,
      SendMessagesInThreads: false,
    });
    await channel.permissionOverwrites.edit(guild.members.me, {
      SendMessages: true,
      SendMessagesInThreads: true,
      CreatePublicThreads: true,
    });
  } catch (err) {
    console.error("Gagal kunci channel curhat (dilewati, nggak fatal):", err);
  }
}

// Sesi karaoke yang lagi aktif, 1 per server. key: guildId
// value: { singerId, votes: Map(voterId -> score) }
const activeKaraoke = new Map();

// Catat pembuat tiap curhat (buat kirim notifikasi balasan lewat DM)
const CURHAT_DB = require("path").join(__dirname, "data", "curhat.json");
function loadCurhat() {
  try { return JSON.parse(require("fs").readFileSync(CURHAT_DB, "utf8")); } catch { return {}; }
}
function simpanPembuatCurhat(messageId, userId) {
  const fs = require("fs");
  const data = loadCurhat();
  data[messageId] = userId;
  fs.mkdirSync(require("path").dirname(CURHAT_DB), { recursive: true });
  fs.writeFileSync(CURHAT_DB, JSON.stringify(data));
}

// Bikin progress bar teks sederhana, dipakai di hasil karaoke
function makeBar(percent, length = 14) {
  const filled = Math.max(0, Math.min(length, Math.round((percent / 100) * length)));
  return "█".repeat(filled) + "░".repeat(length - filled);
}

// Cek apakah sebuah channel ada di dalam category "GALERI"
function isGalleryChannel(channel) {
  return !!(channel.parent && channel.parent.name.toUpperCase().includes("GALERI"));
}

// Pecah array jadi beberapa bagian (dipakai buat bikin baris tombol,
// maksimal 5 tombol per baris sesuai batasan Discord)
function chunk(arr, size) {
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

// Ambil semua role dalam 1 panel, baik yang berupa list biasa (panel.roles)
// maupun yang dikelompokkan per grup (panel.groups), misal domisili per pulau
function getPanelRoles(panel) {
  if (panel.roles) return panel.roles;
  if (panel.groups) return panel.groups.flatMap((g) => g.roles);
  return [];
}

// Pastikan semua role di 1 panel sudah ada di server, bikin kalau belum
async function ensurePanelRoles(guild, panel) {
  await guild.roles.fetch();
  for (const r of getPanelRoles(panel)) {
    const exists = guild.roles.cache.find(
      (role) => role.name.toLowerCase() === r.roleName.toLowerCase()
    );
    if (!exists) {
      await guild.roles.create({
        name: r.roleName,
        color: r.color,
        hoist: false,
        mentionable: false,
      });
      await sleep(350);
    }
  }
}

const BUTTON_STYLE_MAP = {
  Primary: ButtonStyle.Primary,
  Secondary: ButtonStyle.Secondary,
  Success: ButtonStyle.Success,
  Danger: ButtonStyle.Danger,
};

// Bikin baris-baris tombol (ActionRow) dari 1 daftar role
function buildButtonRows(panelKey, rolesList) {
  return chunk(rolesList, 4).map((group) => {
    const row = new ActionRowBuilder();
    for (const r of group) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`rolebtn::${panelKey}::${r.roleName}`)
          .setLabel(r.label)
          .setEmoji(r.emoji)
          .setStyle(BUTTON_STYLE_MAP[r.style] || ButtonStyle.Secondary)
      );
    }
    return row;
  });
}

// Bikin daftar pesan (embed + tombol) dari 1 panel.
// Hasilnya SELALU array, karena panel dengan "groups" (misal domisili per
// pulau) butuh dikirim sebagai beberapa pesan terpisah (batas 5 baris
// tombol per pesan di Discord), sedangkan panel biasa cukup 1 pesan.
function buildPanelMessages(panel) {
  if (panel.groups) {
    const messages = [];

    const introEmbed = new EmbedBuilder()
      .setColor(panel.color)
      .setTitle(panel.title)
      .setDescription(panel.description);
    messages.push({ embeds: [introEmbed] });

    for (const group of panel.groups) {
      const groupEmbed = new EmbedBuilder()
        .setColor(panel.color)
        .setTitle(group.title);
      messages.push({
        embeds: [groupEmbed],
        components: buildButtonRows(panel.key, group.roles),
      });
    }
    return messages;
  }

  const embed = new EmbedBuilder()
    .setColor(panel.color)
    .setTitle(panel.title)
    .setDescription(panel.description);

  return [
    {
      embeds: [embed],
      components: buildButtonRows(panel.key, panel.roles),
    },
  ];
}

// Cari channel berdasarkan nama persis di .env (kalau diisi), atau
// fallback cari channel yang namanya mengandung kata kunci tertentu
function findChannel(guild, envVarName, fallbackKeyword) {
  const configured = process.env[envVarName];
  if (configured) {
    const exact = guild.channels.cache.find(
      (c) => c.isTextBased() && c.name.toLowerCase() === configured.toLowerCase()
    );
    if (exact) return exact;
  }
  return guild.channels.cache.find(
    (c) => c.isTextBased() && c.name.toLowerCase().includes(fallbackKeyword)
  );
}

// Format milidetik jadi teks "X jam Y menit" biar gampang dibaca
function formatDuration(ms) {
  const totalMinutes = Math.ceil(ms / (60 * 1000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours} jam ${minutes} menit`;
  return `${minutes} menit`;
}

async function sendLeaderboard(guild, channel) {
  const top = db.getLeaderboard(guild.id, 10);

  if (top.length === 0) {
    return channel.send(
      "📊 Belum ada yang punya XP nih. Yuk mulai `!daily` atau `!kerja`!"
    );
  }

  const medals = ["🥇", "🥈", "🥉"];
  let description = "";

  for (let i = 0; i < top.length; i++) {
    const entry = top[i];
    let displayName;
    try {
      const member = await guild.members.fetch(entry.userId);
      displayName = member.displayName;
    } catch {
      displayName = "Member tidak dikenal";
    }
    const rank = medals[i] || `#${i + 1}`;
    description += `${rank} **${displayName}** — ${entry.xp} XP\n`;
  }

  const embed = new EmbedBuilder()
    .setColor("#5DADE2")
    .setTitle("🏆 Leaderboard XP")
    .setDescription(description)
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

// Jeda kecil antar pembuatan channel/role biar gak kena rate limit Discord
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Pecah teks panjang jadi beberapa baris biar muat di dalam canvas
function wrapText(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// Bikin gambar quote card bertema Frostline
async function generateQuoteCard(quoteText, authorName, avatarURL) {
  const width = 900;
  const height = 500;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // Background gradient biru malam (tema Frostline)
  const bgGradient = ctx.createLinearGradient(0, 0, width, height);
  bgGradient.addColorStop(0, "#0E1621");
  bgGradient.addColorStop(1, "#1B2631");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // Partikel salju halus
  ctx.fillStyle = "rgba(234, 242, 248, 0.6)";
  const particles = [
    [60, 60], [840, 70], [50, 440], [850, 430],
    [450, 40], [120, 250], [780, 250],
  ];
  for (const [px, py] of particles) {
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tanda kutip besar dekoratif
  ctx.fillStyle = "rgba(93, 173, 226, 0.35)";
  ctx.font = "bold 140px Georgia, serif";
  ctx.fillText("\u201C", 50, 160);

  // Teks quote, ditengahkan & dibungkus otomatis
  ctx.fillStyle = "#EAF2F8";
  ctx.font = "44px Arial, sans-serif";
  ctx.textAlign = "center";
  const lines = wrapText(ctx, quoteText, width - 160);
  const lineHeight = 58;
  const startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    ctx.fillText(line, width / 2, startY + i * lineHeight);
  });

  // Garis aksen tipis
  ctx.strokeStyle = "#5DADE2";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 70, startY + lines.length * lineHeight + 20);
  ctx.lineTo(width / 2 + 70, startY + lines.length * lineHeight + 20);
  ctx.stroke();

  // Nama author di bawah
  ctx.fillStyle = "#85929E";
  ctx.font = "26px Arial, sans-serif";
  ctx.fillText(
    `\u2014 ${authorName}`,
    width / 2,
    startY + lines.length * lineHeight + 65
  );

  // Avatar bulat kecil (kalau berhasil diambil)
  try {
    const avatar = await loadImage(avatarURL);
    const r = 28;
    const ax = width / 2;
    const ay = startY + lines.length * lineHeight + 110;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, ax - r, ay - r, r * 2, r * 2);
    ctx.restore();
    ctx.strokeStyle = "#5DADE2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.stroke();
  } catch {
    // kalau avatar gagal dimuat, lewati aja, kartu tetap jalan tanpa foto
  }

  return canvas.toBuffer("image/png");
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

const PREFIX = "!";

require("./moderation.js")(client);
require("./komunitas.js")(client);
require("./keamanan.js")(client);
require("./backup.js")(client);
require("./ktp.js")(client);
require("./tiket.js")(client);

client.once("ready", () => {
  console.log(`Bot aktif sebagai ${client.user.tag}`);
});

// Hitung like di galeri lewat reaction (emoji apa aja dihitung sebagai like)
async function handleGalleryReaction(reaction, user, delta) {
  if (user.bot) return;
  try {
    if (reaction.partial) await reaction.fetch();
    if (reaction.message.partial) await reaction.message.fetch();
  } catch {
    return;
  }
  const msg = reaction.message;
  if (!msg.guild || msg.attachments.size === 0) return;
  if (!isGalleryChannel(msg.channel)) return;
  if (msg.author.bot) return;
  gallery.changeLikes(msg.guild.id, msg.author.id, delta);
}

client.on("messageReactionAdd", (reaction, user) =>
  handleGalleryReaction(reaction, user, 1)
);
client.on("messageReactionRemove", (reaction, user) =>
  handleGalleryReaction(reaction, user, -1)
);

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // Hitung upload galeri (foto/video) walau bukan command
  if (
    message.guild &&
    message.attachments.size > 0 &&
    isGalleryChannel(message.channel)
  ) {
    gallery.addUpload(message.guild.id, message.author.id);
  }

  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === "setup") {
    // Hanya admin yang boleh jalankan setup
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply(
        "❌ Cuma Administrator yang boleh jalankan command ini."
      );
    }

    const guild = message.guild;
    const confirmMsg = await message.reply(
      "⏳ Lagi bikin category & channel, tunggu sebentar..."
    );

    try {
      let totalCategory = 0;
      let totalChannel = 0;

      for (const category of serverStructure) {
        // Cek kalau category dengan nama sama udah ada, skip biar gak dobel
        let existingCategory = guild.channels.cache.find(
          (c) =>
            c.type === ChannelType.GuildCategory &&
            c.name.toLowerCase() === category.name.toLowerCase()
        );

        let createdCategory;
        if (existingCategory) {
          createdCategory = existingCategory;
        } else {
          createdCategory = await guild.channels.create({
            name: category.name,
            type: ChannelType.GuildCategory,
          });
          totalCategory++;
        }

        for (const ch of category.channels) {
          // Cek kalau channel dengan nama sama di category itu udah ada
          const exists = guild.channels.cache.find(
            (c) =>
              c.parentId === createdCategory.id &&
              c.name === ch.name.toLowerCase().replace(/\s+/g, "-")
          );
          if (exists) continue;

          await guild.channels.create({
            name: ch.name,
            type:
              ch.type === "voice"
                ? ChannelType.GuildVoice
                : ChannelType.GuildText,
            parent: createdCategory.id,
          });
          totalChannel++;
          await sleep(300);
        }
      }

      await confirmMsg.edit(
        `✅ Setup selesai!\n📁 ${totalCategory} category baru\n💬 ${totalChannel} channel baru dibuat.\n\nSilakan isi channel-channelnya sesuai kebutuhan ya!`
      );
    } catch (err) {
      console.error(err);
      await confirmMsg.edit(
        "❌ Ada error waktu bikin channel. Pastikan bot punya permission **Manage Channels**."
      );
    }
  }

  if (command === "setuproles") {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply(
        "❌ Cuma Administrator yang boleh jalankan command ini."
      );
    }

    const guild = message.guild;
    const confirmMsg = await message.reply(
      "⏳ Lagi bikin role, ini mungkin agak lama karena jumlahnya banyak..."
    );

    try {
      // Pastikan cache role lengkap dulu
      await guild.roles.fetch();

      let totalRole = 0;
      let totalSkip = 0;

      for (const group of roleStructure) {
        for (const r of group.roles) {
          const exists = guild.roles.cache.find(
            (role) => role.name.toLowerCase() === r.name.toLowerCase()
          );
          if (exists) {
            totalSkip++;
            continue;
          }

          await guild.roles.create({
            name: r.name,
            color: r.color,
            hoist: false,
            mentionable: false,
          });
          totalRole++;
          await sleep(400);
        }
      }

      await confirmMsg.edit(
        `✅ Setup role selesai!\n🆕 ${totalRole} role baru dibuat\n⏭️ ${totalSkip} role dilewati (sudah ada)\n\nUrutan hierarki role masih default, atur manual kalau perlu lewat Server Settings > Roles (drag & drop).`
      );
    } catch (err) {
      console.error(err);
      await confirmMsg.edit(
        "❌ Ada error waktu bikin role. Pastikan bot punya permission **Manage Roles**, dan role bot ada di posisi paling atas."
      );
    }
  }

  if (command === "quote") {
    const quoteText = args.join(" ").trim();

    if (!quoteText) {
      return message.reply(
        "❌ Tulis kata-katanya juga ya, contoh:\n`!quote Hidup itu kayak salju, indah tapi cepat mencair`"
      );
    }
    if (quoteText.length > 200) {
      return message.reply(
        "❌ Kepanjangan! Maksimal 200 karakter biar muat di kartu."
      );
    }

    // Cari channel quotes (bisa diatur manual lewat .env QUOTE_CHANNEL)
    const quoteChannel = findChannel(message.guild, "QUOTE_CHANNEL", "quote");

    if (!quoteChannel) {
      return message.reply(
        '❌ Channel "quotes" belum ketemu di server ini. Jalankan `!setup` dulu, atau pastikan ada channel bernama mengandung kata "quote".'
      );
    }

    try {
      const authorName = message.member?.displayName || message.author.username;
      const avatarURL = message.author.displayAvatarURL({
        extension: "png",
        size: 128,
      });

      const imageBuffer = await generateQuoteCard(
        quoteText,
        authorName,
        avatarURL
      );
      const attachment = new AttachmentBuilder(imageBuffer, {
        name: "quote-card.png",
      });

      const embed = new EmbedBuilder()
        .setColor("#5DADE2")
        .setDescription(`"${quoteText}"`)
        .setFooter({ text: `\u2014 ${authorName}`, iconURL: avatarURL })
        .setImage("attachment://quote-card.png")
        .setTimestamp();

      await quoteChannel.send({ embeds: [embed], files: [attachment] });
      await message.reply(`✅ Quote kamu udah dikirim ke ${quoteChannel}!`);
    } catch (err) {
      console.error(err);
      await message.reply(
        "❌ Ada error waktu bikin quote card. Pastikan bot punya permission **Send Messages** & **Attach Files** di channel quotes."
      );
    }
  }

  if (command === "daily") {
    const guildId = message.guild.id;
    const userId = message.author.id;
    const user = db.getUser(guildId, userId);
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000; // 24 jam

    if (now - user.lastDaily < cooldown) {
      const remaining = cooldown - (now - user.lastDaily);
      return message.reply(
        `⏳ Kamu udah klaim **daily** hari ini. Coba lagi dalam **${formatDuration(
          remaining
        )}**.`
      );
    }

    const xpGained = Math.floor(Math.random() * 50) + 50; // 50-99 XP
    const updated = db.updateUser(guildId, userId, {
      xp: user.xp + xpGained,
      lastDaily: now,
    });

    await message.reply(
      `🎉 Kamu dapat **${xpGained} XP** dari daily reward!\nTotal XP kamu sekarang: **${updated.xp} XP**`
    );
  }

  if (command === "kerja") {
    const guildId = message.guild.id;
    const userId = message.author.id;
    const user = db.getUser(guildId, userId);
    const now = Date.now();
    const cooldown = 60 * 60 * 1000; // 1 jam

    if (now - user.lastKerja < cooldown) {
      const remaining = cooldown - (now - user.lastKerja);
      return message.reply(
        `⏳ Kamu masih capek kerja. Istirahat dulu **${formatDuration(
          remaining
        )}** lagi.`
      );
    }

    const jobs = [
      "jaga warung",
      "nambang kristal es",
      "jadi kurir salju",
      "bersihin gudang",
      "jualan es krim",
      "jadi admin dadakan",
      "nge-mod chat",
    ];
    const job = jobs[Math.floor(Math.random() * jobs.length)];
    const xpGained = Math.floor(Math.random() * 20) + 10; // 10-29 XP

    const updated = db.updateUser(guildId, userId, {
      xp: user.xp + xpGained,
      lastKerja: now,
    });

    await message.reply(
      `💼 Kamu kerja **${job}** dan dapat **${xpGained} XP**!\nTotal XP kamu sekarang: **${updated.xp} XP**`
    );
  }

  if (command === "leaderboard" || command === "lb") {
    await sendLeaderboard(message.guild, message.channel);
  }

  const ROLE_PANEL_COMMANDS = {
    rolestatus: "status",
    rolegame: "game",
    rolepersonality: "personality",
    roledomicile: "domicile",
  };

  if (ROLE_PANEL_COMMANDS[command]) {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply(
        "❌ Cuma Administrator yang boleh jalankan command ini."
      );
    }

    const panelKey = ROLE_PANEL_COMMANDS[command];
    const panel = rolePanels.find((p) => p.key === panelKey);

    const loadingMsg = await message.reply(
      "⏳ Lagi siapin panel role, tunggu sebentar..."
    );

    try {
      await ensurePanelRoles(message.guild, panel);
      const panelMessages = buildPanelMessages(panel);

      for (const msg of panelMessages) {
        await message.channel.send(msg);
        await sleep(400);
      }

      await loadingMsg.delete();
    } catch (err) {
      console.error(err);
      await loadingMsg.edit(
        "❌ Ada error waktu bikin panel role. Pastikan bot punya permission **Manage Roles** dan role bot ada di posisi paling atas."
      );
    }
  }

  // ===================== KARAOKE =====================
  if (command === "karaoke") {
    const target = message.mentions.users.first();
    if (!target) {
      return message.reply("❌ Tag orangnya juga ya, contoh: `!karaoke @morgan`");
    }
    if (activeKaraoke.has(message.guild.id)) {
      return message.reply(
        "❌ Masih ada sesi karaoke yang lagi berjalan. Tutup dulu pakai `!selesaikaraoke`."
      );
    }

    activeKaraoke.set(message.guild.id, { singerId: target.id, votes: new Map() });

    const embed = new EmbedBuilder()
      .setColor("#5DADE2")
      .setTitle("🎤 Penilaian Karaoke Dibuka!")
      .setDescription(
        `Penampilan **${target.username}** lagi dinilai!\nKetik \`!nilai <angka 1-100>\` buat kasih nilai.\n\nAdmin ketik \`!selesaikaraoke\` buat tutup sesi & lihat hasilnya.`
      );
    await message.channel.send({ embeds: [embed] });
  }

  if (command === "nilai") {
    const session = activeKaraoke.get(message.guild.id);
    if (!session) {
      return message.reply("❌ Nggak ada sesi karaoke yang lagi aktif.");
    }
    if (message.author.id === session.singerId) {
      return message.reply("❌ Nggak boleh kasih nilai ke diri sendiri 😅");
    }
    const score = parseFloat(args[0]);
    if (isNaN(score) || score < 1 || score > 100) {
      return message.reply("❌ Nilai harus angka 1-100, contoh: `!nilai 95`");
    }
    session.votes.set(message.author.id, score);
    await message.reply(`✅ Nilai kamu **${score}** buat penampilan ini udah dicatat.`);
  }

  if (command === "selesaikaraoke") {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply("❌ Cuma Administrator yang boleh tutup sesi.");
    }
    const session = activeKaraoke.get(message.guild.id);
    if (!session) {
      return message.reply("❌ Nggak ada sesi karaoke yang lagi aktif.");
    }

    const scores = Array.from(session.votes.values());
    activeKaraoke.delete(message.guild.id);

    if (scores.length === 0) {
      return message.channel.send("📭 Sesi ditutup, tapi belum ada yang kasih nilai.");
    }

    for (const s of scores) {
      karaoke.addScore(message.guild.id, session.singerId, s);
    }

    const average = scores.reduce((a, b) => a + b, 0) / scores.length;
    const singer = await client.users.fetch(session.singerId);

    const embed = new EmbedBuilder()
      .setColor("#5DADE2")
      .setTitle("🎵 Hasil Karaoke")
      .setDescription(`Penampilan **${singer.username}** telah selesai dinilai!`)
      .addFields(
        { name: "🧑 Penyanyi", value: `${singer}`, inline: true },
        { name: "📊 Skor Akhir", value: `${average.toFixed(2)} / 100`, inline: true },
        { name: "👥 Total Penilai", value: `${scores.length} warga`, inline: true },
        { name: "Hasil Penilaian", value: `${makeBar(average)} ${average.toFixed(0)}%` }
      )
      .setTimestamp();

    await message.channel.send({ embeds: [embed] });
  }

  if (command === "leaderboardkaraoke" || command === "lbkaraoke") {
    const top = karaoke.getLeaderboard(message.guild.id, 10);
    if (top.length === 0) {
      return message.channel.send("📊 Belum ada data karaoke. Yuk mulai `!karaoke @orang`!");
    }

    const medals = ["🥇", "🥈", "🥉"];
    let description = "";
    for (let i = 0; i < top.length; i++) {
      const entry = top[i];
      let displayName;
      try {
        const member = await message.guild.members.fetch(entry.userId);
        displayName = member.displayName;
      } catch {
        displayName = "Warga tidak dikenal";
      }
      const rank = medals[i] || `#${i + 1}`;
      description += `${rank} **${displayName}** — ${entry.average.toFixed(
        2
      )} dari ${entry.totalVotes} penilaian (total: ${entry.totalScore})\n`;
    }

    const embed = new EmbedBuilder()
      .setColor("#5DADE2")
      .setTitle("🏆 Leaderboard Karaoke")
      .setDescription(description)
      .setTimestamp();

    const resetRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("karaoke_reset")
        .setLabel("Reset Leaderboard")
        .setStyle(ButtonStyle.Danger)
    );

    await message.channel.send({ embeds: [embed], components: [resetRow] });
  }

  if (command === "resetleaderboardkaraoke") {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply("❌ Cuma Administrator yang boleh reset leaderboard.");
    }
    karaoke.resetLeaderboard(message.guild.id);
    await message.reply("✅ Leaderboard karaoke sudah direset.");
  }

  // ===================== CURHAT ANONIM =====================
  if (command === "curhat") {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply("❌ Cuma Administrator yang boleh jalankan command ini.");
    }
    const curhatChannel = findChannel(message.guild, "CURHAT_CHANNEL", "curhat");
    if (!curhatChannel) {
      return message.reply('❌ Channel "curhat" belum ketemu di server ini.');
    }

    await tryLockCurhatChannel(message.guild, curhatChannel);

    const introEmbed = new EmbedBuilder()
      .setColor("#AF7AC5")
      .setTitle("📮 Pesan Curhat")
      .setDescription(
        "Ketik curhatanmu secara anonim. Nggak ada yang tau ini dari kamu, aman banget.\nKlik **Curhat Yuk** buat mulai, atau **Balas** di pesan curhatan siapa pun buat nanggepin lewat thread-nya."
      );
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("curhat_open")
        .setLabel("Curhat Yuk")
        .setEmoji("💬")
        .setStyle(ButtonStyle.Primary)
    );

    await curhatChannel.send({ embeds: [introEmbed], components: [row] });
    await message.reply(`✅ Panel curhat sudah dikirim ke ${curhatChannel}!`);
  }

  // ===================== LEADERBOARD GALERI =====================
  if (command === "leaderboardgaleri" || command === "lbgaleri") {
    await sendGalleryLeaderboard(message.guild, message.channel);
  }

  if (command === "resetgaleri") {
    if (
      !message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    ) {
      return message.reply("❌ Cuma Administrator yang boleh reset leaderboard galeri.");
    }
    gallery.resetGallery(message.guild.id);
    await message.reply("✅ Leaderboard galeri sudah direset.");
  }
});

// Kirim embed leaderboard galeri (Top Like & Top Upload)
async function sendGalleryLeaderboard(guild, channel) {
  const topLikes = gallery.getTop(guild.id, "likes", 8);
  const topUploads = gallery.getTop(guild.id, "uploads", 8);

  if (topLikes.length === 0 && topUploads.length === 0) {
    return channel.send("📊 Belum ada aktivitas galeri yang tercatat.");
  }

  const medals = ["🥇", "🥈", "🥉"];
  const formatList = async (list, unit) => {
    let text = "";
    for (let i = 0; i < list.length; i++) {
      let name;
      try {
        const member = await guild.members.fetch(list[i].userId);
        name = member.displayName;
      } catch {
        name = "Warga tidak dikenal";
      }
      const rank = medals[i] || `#${i + 1}`;
      text += `${rank} **${name}** — ${list[i][unit]}${unit === "likes" ? " like" : "x upload"}\n`;
    }
    return text || "Belum ada data.";
  };

  const embed = new EmbedBuilder()
    .setColor("#D252E1")
    .setTitle("🏆 Leaderboard Galeri Warga")
    .setDescription("Upload foto/video dan kumpulkan like sebanyak-banyaknya!")
    .addFields(
      { name: "💗 Top Like", value: await formatList(topLikes, "likes") },
      { name: "📤 Top Upload", value: await formatList(topUploads, "uploads") }
    )
    .setTimestamp();

  await channel.send({ embeds: [embed] });
}

// ================================================================
//  Handler klik tombol role (button role)
// ================================================================
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isButton() || !interaction.customId.startsWith("rolebtn::")) {
    return; // ditangani handler lain di bawah
  }

  const [, panelKey, roleName] = interaction.customId.split("::");
  const panel = rolePanels.find((p) => p.key === panelKey);
  if (!panel) return;

  try {
    await interaction.guild.roles.fetch();
    const role = interaction.guild.roles.cache.find(
      (r) => r.name.toLowerCase() === roleName.toLowerCase()
    );

    if (!role) {
      return interaction.reply({
        content: `❌ Role **${roleName}** belum ada di server. Minta admin jalankan \`!role${panelKey}\` dulu.`,
        ephemeral: true,
      });
    }

    const member = interaction.member;
    const hasRole = member.roles.cache.has(role.id);

    if (panel.exclusive) {
      // Mode exclusive: lepas dulu semua role lain di panel yang sama
      const otherRoleNames = getPanelRoles(panel)
        .map((r) => r.roleName.toLowerCase())
        .filter((n) => n !== roleName.toLowerCase());

      const rolesToRemove = member.roles.cache.filter((r) =>
        otherRoleNames.includes(r.name.toLowerCase())
      );
      if (rolesToRemove.size > 0) {
        await member.roles.remove(rolesToRemove);
      }

      if (hasRole) {
        await member.roles.remove(role);
        return interaction.reply({
          content: `✅ Role **${role.name}** dilepas.`,
          ephemeral: true,
        });
      } else {
        await member.roles.add(role);
        return interaction.reply({
          content: `✅ Role kamu sekarang **${role.name}**!`,
          ephemeral: true,
        });
      }
    } else {
      // Mode non-exclusive: toggle biasa, boleh pilih banyak
      if (hasRole) {
        await member.roles.remove(role);
        return interaction.reply({
          content: `✅ Role **${role.name}** dilepas.`,
          ephemeral: true,
        });
      } else {
        await member.roles.add(role);
        return interaction.reply({
          content: `✅ Role **${role.name}** ditambahkan!`,
          ephemeral: true,
        });
      }
    }
  } catch (err) {
    console.error(err);
    if (!interaction.replied) {
      await interaction.reply({
        content:
          "❌ Gagal mengubah role. Pastikan bot punya permission **Manage Roles** dan role bot ada di posisi paling atas.",
        ephemeral: true,
      });
    }
  }
});

// ================================================================
//  Handler buat tombol reset karaoke & seluruh fitur curhat anonim
// ================================================================
client.on("interactionCreate", async (interaction) => {
  try {
    // Tombol reset leaderboard karaoke
    if (interaction.isButton() && interaction.customId === "karaoke_reset") {
      if (
        !interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)
      ) {
        return interaction.reply({
          content: "❌ Cuma Administrator yang boleh reset leaderboard.",
          ephemeral: true,
        });
      }
      karaoke.resetLeaderboard(interaction.guild.id);
      return interaction.reply({
        content: "✅ Leaderboard karaoke sudah direset.",
        ephemeral: true,
      });
    }

    // Tombol "Curhat Yuk" -> buka form/modal
    if (interaction.isButton() && interaction.customId === "curhat_open") {
      const modal = new ModalBuilder()
        .setCustomId("curhat_modal")
        .setTitle("Pesan Curhat Anonim");
      const input = new TextInputBuilder()
        .setCustomId("curhat_text")
        .setLabel("Tulis curhatanmu di sini")
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    // Tombol "Balas" di pesan curhat -> buka form balasan
    if (interaction.isButton() && interaction.customId.startsWith("curhat_reply::")) {
      const [, originalId] = interaction.customId.split("::");
      const modal = new ModalBuilder()
        .setCustomId(`curhat_reply_modal::${originalId}`)
        .setTitle("Balas Curhatan (Anonim)");
      const input = new TextInputBuilder()
        .setCustomId("curhat_text")
        .setLabel("Tulis balasanmu di sini")
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      return interaction.showModal(modal);
    }

    // Submit form curhat baru
    if (interaction.isModalSubmit() && interaction.customId === "curhat_modal") {
      const text = interaction.fields.getTextInputValue("curhat_text");
      const curhatChannel = findChannel(interaction.guild, "CURHAT_CHANNEL", "curhat");
      if (!curhatChannel) {
        return interaction.reply({
          content: '❌ Channel "curhat" belum ketemu di server ini.',
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setColor("#AF7AC5")
        .setTitle("📮 Pesan Curhat")
        .setDescription(text)
        .setFooter({ text: "Anonim Curhat" })
        .setTimestamp();

      const sent = await curhatChannel.send({ embeds: [embed] });
      await sent.edit({ embeds: [embed], components: [buildCurhatButtons(sent.id)] });
      simpanPembuatCurhat(sent.id, interaction.user.id);

      // Bikin thread khusus buat balasan curhatan ini, biar nggak numpuk
      // berantakan di channel utama
      let thread = null;
      try {
        thread = await sent.startThread({
          name: "💬 Balasan Curhat",
          autoArchiveDuration: 1440, // 24 jam
        });
      } catch (err) {
        console.error("Gagal bikin thread curhat:", err);
      }

      // Balasan otomatis dari AI (kalau ANTHROPIC_API_KEY diisi di .env)
      getAIReply(text)
        .then(async (aiText) => {
          if (!aiText || !thread) return;
          const aiEmbed = new EmbedBuilder()
            .setColor("#5DADE2")
            .setTitle("🤖 Balasan Otomatis dari AI")
            .setDescription(aiText)
            .setFooter({ text: "Dibalas otomatis oleh AI, bukan warga asli" });
          await thread.send({
            embeds: [aiEmbed],
            components: [buildCurhatButtons(sent.id)],
          });
        })
        .catch((err) => console.error("Gagal kirim balasan AI ke thread:", err));

      return interaction.reply({
        content: "✅ Curhatan kamu udah dikirim secara anonim!",
        ephemeral: true,
      });
    }

    // Submit form balasan curhat
    if (
      interaction.isModalSubmit() &&
      interaction.customId.startsWith("curhat_reply_modal::")
    ) {
      const [, originalId] = interaction.customId.split("::");
      const text = interaction.fields.getTextInputValue("curhat_text");
      const curhatChannel = findChannel(interaction.guild, "CURHAT_CHANNEL", "curhat");
      if (!curhatChannel) {
        return interaction.reply({
          content: '❌ Channel "curhat" belum ketemu di server ini.',
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setColor("#AF7AC5")
        .setTitle("💬 Balasan Curhat")
        .setDescription(text)
        .setFooter({ text: "Anonim Curhat" })
        .setTimestamp();

      // Cari thread yang nempel di curhatan aslinya. Kalau belum ada
      // (misal threadnya kehapus/gagal dibikin pas awal), bikin baru.
      let thread;
      try {
        const originalMsg = await curhatChannel.messages.fetch(originalId);
        thread = originalMsg.thread;
        if (!thread) {
          thread = await originalMsg.startThread({
            name: "💬 Balasan Curhat",
            autoArchiveDuration: 1440,
          });
        }
      } catch (err) {
        return interaction.reply({
          content: "❌ Curhatan aslinya udah nggak ketemu, nggak bisa balas ke sana.",
          ephemeral: true,
        });
      }

      // Tombolnya selalu nunjuk ke curhatan ASLI (bukan ke balasan ini),
      // soalnya thread-nya nempel di pesan curhatan asli
      await thread.send({ embeds: [embed], components: [buildCurhatButtons(originalId)] });

      // Kabari pembuat curhat lewat DM (kecuali dia membalas curhatnya sendiri)
      const pembuatId = loadCurhat()[originalId];
      if (pembuatId && pembuatId !== interaction.user.id) {
        client.users
          .send(pembuatId, `💬 Curhat kamu mendapatkan balasan anonim!\nLihat di sini: ${thread.url}`)
          .catch(() => console.warn("Notifikasi curhat gagal (DM mungkin ditutup)."));
      }

      return interaction.reply({
        content: "✅ Balasan kamu udah dikirim secara anonim di thread-nya!",
        ephemeral: true,
      });
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable() && !interaction.replied) {
      await interaction.reply({
        content: "❌ Ada error waktu memproses ini. Coba lagi ya.",
        ephemeral: true,
      });
    }
  }
});

// ================================================================
//  Auto-post leaderboard galeri tiap Senin & Jumat jam 20:45
//  (waktu komputer/server yang jalanin bot)
// ================================================================
let lastGalleryPostKey = null;

setInterval(async () => {
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const isMonOrFri = now.getDay() === 1 || now.getDay() === 5;

  if (
    isMonOrFri &&
    now.getHours() === 20 &&
    now.getMinutes() === 45 &&
    lastGalleryPostKey !== todayKey
  ) {
    lastGalleryPostKey = todayKey;
    for (const guild of client.guilds.cache.values()) {
      const galleryChannel = findChannel(guild, "GALLERY_CHANNEL", "leaderboard-galeri");
      if (galleryChannel) {
        try {
          await sendGalleryLeaderboard(guild, galleryChannel);
        } catch (err) {
          console.error(`Gagal auto-post leaderboard galeri di guild ${guild.id}:`, err);
        }
      }
    }
  }
}, 60 * 1000);

// ================================================================
//  Auto-post leaderboard tiap hari jam 09:00 waktu server/komputer
//  yang jalanin bot. Dicek tiap menit, cuma kirim 1x per hari.
// ================================================================
let lastAutoPostDate = null;

setInterval(async () => {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);

  if (now.getHours() === 9 && now.getMinutes() === 0 && lastAutoPostDate !== todayStr) {
    lastAutoPostDate = todayStr;

    for (const guild of client.guilds.cache.values()) {
      const lbChannel = findChannel(guild, "LEADERBOARD_CHANNEL", "leaderboard");
      if (lbChannel) {
        try {
          await sendLeaderboard(guild, lbChannel);
        } catch (err) {
          console.error(`Gagal auto-post leaderboard di guild ${guild.id}:`, err);
        }
      }
    }
  }
}, 60 * 1000);

client.login(process.env.DISCORD_TOKEN);
