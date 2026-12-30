// ================================================================
//  Edit struktur server di sini.
//  Tambah / hapus / ubah nama category & channel sesuka kamu.
//  type: "text"  -> channel teks
//  type: "voice" -> channel voice
// ================================================================

module.exports = [
  {
    name: "GALERI",
    channels: [
      { name: "📢┆info-galeri", type: "text" },
      { name: "🏆┆leaderboard-galeri", type: "text" },
      { name: "💗┆postingan-favorit", type: "text" },
      { name: "😎┆random", type: "text" },
      { name: "🧍┆selfie", type: "text" },
      { name: "🧢┆ootd", type: "text" },
      { name: "👨‍🎤┆cosplay", type: "text" },
      { name: "💑┆bucin", type: "text" },
      { name: "💼┆kerja", type: "text" },
      { name: "🐈┆hewan", type: "text" },
      { name: "🍜┆makanan", type: "text" },
      { name: "⚽┆olahraga", type: "text" },
      { name: "🏎️┆otomotif", type: "text" },
      { name: "🌲┆pemandangan", type: "text" },
      { name: "🎼┆cover-musik", type: "text" },
      { name: "🎨┆karya-seni", type: "text" },
      { name: "📷┆fotografi", type: "text" },
      { name: "😜┆meme", type: "text" },
    ],
  },
  {
    name: "RUANG NOBAR",
    channels: [
      { name: "📢┆info-nobar", type: "text" },
      { name: "🗓️┆jadwal-nobar", type: "text" },
      { name: "🗳️┆voting-nobar", type: "text" },
      { name: "💬┆chat-nobar", type: "text" },
      { name: "📺┆Layar Nobar", type: "voice" },
    ],
  },
  {
    name: "RUANG BELAJAR",
    channels: [
      { name: "📢┆info-kelas", type: "text" },
      { name: "🆘┆bantuan-tugas", type: "text" },
      { name: "📚┆materi-kelas", type: "text" },
      { name: "📋┆list-guru", type: "text" },
      { name: "💡┆tip-guru", type: "text" },
      { name: "📝┆daftar-guru", type: "text" },
      { name: "🎁┆reward-kelas", type: "text" },
      { name: "👥┆Ruang Guru", type: "voice" },
      { name: "📖┆Ruang Belajar", type: "voice" },
      { name: "🏫┆Ruang Kelas", type: "voice" },
    ],
  },
  {
    name: "RUANG KARAOKE",
    channels: [
      { name: "📢┆info-karaoke", type: "text" },
      { name: "💬┆chat-karaoke", type: "text" },
      { name: "💸┆sawer-karaoke", type: "text" },
      { name: "🎯┆skor-karaoke", type: "text" },
      { name: "🏆┆leaderboard-karaoke", type: "text" },
      { name: "🔧┆pengaturan-karaoke", type: "text" },
      { name: "📒┆tutorial-karaoke", type: "text" },
      { name: "🎙️┆Studio Karaoke", type: "voice" },
    ],
  },
  {
    name: "RUANG CURHAT",
    channels: [
      { name: "📢┆info-curhat", type: "text" },
      { name: "💬┆chat-curhat", type: "text" },
      { name: "💭┆curhat-publik", type: "text" },
      { name: "🕵️┆anonim-curhat", type: "text" },
      { name: "🗣️┆forum-curhat", type: "text" },
      { name: "📝┆daftar-konsultan", type: "text" },
      { name: "💡┆tip-konsultan", type: "text" },
      { name: "🎟️┆tiket-curhat", type: "text" },
      { name: "🔒┆Ruang Konsultan", type: "voice" },
      { name: "🔊┆Ruang Curhat", type: "voice" },
      { name: "🔐┆Ruang Private", type: "voice" },
    ],
  },
];