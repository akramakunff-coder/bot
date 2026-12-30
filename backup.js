// Backup & pemulihan role + channel (khusus owner server)
const fs = require("fs");
const path = require("path");
const { ChannelType } = require("discord.js");

const file = (id) => path.join(__dirname, "data", `backup-${id}.json`);

async function backup(guild) {
  await guild.members.fetch();
  await guild.roles.fetch();
  await guild.channels.fetch();
  const data = {
    waktu: Date.now(),
    roles: guild.roles.cache
      .filter((r) => !r.managed && r.id !== guild.id)
      .sort((a, b) => a.position - b.position)
      .map((r) => ({ id: r.id, name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable,
        permissions: r.permissions.bitfield.toString(), members: r.members.map((m) => m.id) })),
    channels: guild.channels.cache
      .filter((c) => !c.isThread())
      .map((c) => ({ id: c.id, name: c.name, type: c.type, parentId: c.parentId, position: c.rawPosition, topic: c.topic || null,
        overwrites: c.permissionOverwrites.cache.map((o) => ({ id: o.id, type: o.type,
          allow: o.allow.bitfield.toString(), deny: o.deny.bitfield.toString() })) })),
  };
  fs.mkdirSync(path.dirname(file(guild.id)), { recursive: true });
  fs.writeFileSync(file(guild.id), JSON.stringify(data));
  return data;
}

async function pulihkan(guild) {
  const data = JSON.parse(fs.readFileSync(file(guild.id), "utf8"));
  await guild.members.fetch();
  await guild.roles.fetch();
  await guild.channels.fetch();
  const izinBot = guild.members.me.permissions.bitfield;
  const idBaru = new Map(); // id lama -> id sekarang
  let role = 0, channel = 0, gagal = 0;

  for (const r of data.roles) {
    let ada = guild.roles.cache.get(r.id) || guild.roles.cache.find((x) => x.name === r.name);
    if (!ada) {
      try {
        ada = await guild.roles.create({ name: r.name, color: r.color, hoist: r.hoist, mentionable: r.mentionable,
          permissions: BigInt(r.permissions) & izinBot });
        role++;
        for (const id of r.members) {
          await guild.members.cache.get(id)?.roles.add(ada).catch(() => gagal++);
        }
      } catch (err) { console.error(err); gagal++; continue; }
    }
    idBaru.set(r.id, ada.id);
  }

  // Category dipulihkan duluan supaya channel bisa masuk ke dalamnya
  const urut = [...data.channels].sort((a, b) =>
    (b.type === ChannelType.GuildCategory) - (a.type === ChannelType.GuildCategory) || a.position - b.position);
  for (const c of urut) {
    let ada = guild.channels.cache.get(c.id) ||
      guild.channels.cache.find((x) => x.name === c.name && x.type === c.type && x.parentId === (idBaru.get(c.parentId) || null));
    if (!ada) {
      try {
        ada = await guild.channels.create({
          name: c.name, type: c.type, parent: idBaru.get(c.parentId), topic: c.topic || undefined,
          permissionOverwrites: c.overwrites
            .map((o) => ({ id: idBaru.get(o.id) || o.id, type: o.type, allow: BigInt(o.allow) & izinBot, deny: BigInt(o.deny) & izinBot }))
            .filter((o) => o.id === guild.id || guild.roles.cache.has(o.id) || guild.members.cache.has(o.id)),
        });
        channel++;
      } catch (err) { console.error(err); gagal++; continue; }
    }
    idBaru.set(c.id, ada.id);
  }
  return `✅ Dipulihkan: ${role} role, ${channel} channel. Gagal: ${gagal}.`;
}

module.exports = (client) => {
  let sibuk = false;
  client.on("messageCreate", async (m) => {
    const cmd = m.content.trim().toLowerCase();
    if (!m.guild || (cmd !== "!backup" && cmd !== "!pulihkan")) return;
    if (m.author.id !== m.guild.ownerId) return m.reply("❌ Cuma owner server.");
    if (sibuk) return m.reply("⏳ Masih diproses.");
    sibuk = true;
    try {
      if (cmd === "!backup") {
        const d = await backup(m.guild);
        await m.reply(`✅ Backup tersimpan: ${d.roles.length} role, ${d.channels.length} channel.`);
      } else if (!fs.existsSync(file(m.guild.id))) {
        await m.reply("❌ Belum ada backup.");
      } else {
        await m.reply("⏳ Memulihkan...");
        const hasil = await pulihkan(m.guild);
        await m.author.send(hasil).catch(() => console.log(hasil));
      }
    } catch (err) {
      console.error(err);
      await m.author.send("❌ Gagal. Cek terminal bot.").catch(() => {});
    } finally {
      sibuk = false;
    }
  });
};
