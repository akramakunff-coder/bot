// ================================================================
//  Konfigurasi panel button-role.
//  Tiap panel punya: key, judul, deskripsi embed, warna, mode
//  exclusive (true = cuma boleh pilih 1, false = boleh pilih banyak),
//  dan daftar role (label tombol, emoji, nama role asli di server,
//  warna role kalau belum ada & perlu dibuat otomatis, serta style
//  tombolnya: Primary / Secondary / Success / Danger).
// ================================================================

module.exports = [
  {
    key: "status",
    title: "💗 CHOOSE YOUR STATUS",
    description:
      "Tunjukkan status hubungan dan kepribadianmu melalui role yang paling menggambarkan dirimu!\n" +
      "Pilih role sesuai keadaanmu saat ini. Tidak perlu malu, karena setiap orang punya cerita dan karakter masing-masing. 😉\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "**HOW TO GET YOUR ROLE**\n" +
      "Klik tombol atau pilih menu role yang tersedia untuk mendapatkan role pilihanmu.\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "Choose your identity, express yourself, and enjoy being part of Frostline! 🧊💎",
    color: "#FF73FA",
    exclusive: true, // cuma boleh 1 status aktif
    roles: [
      { label: "Single", emoji: "💗", roleName: "💗 SINGLE", color: "#FF8FAB", style: "Primary" },
      { label: "Taken", emoji: "❤️", roleName: "❤️ TAKEN", color: "#E74C3C", style: "Danger" },
      { label: "Buaya", emoji: "🐊", roleName: "🐊 BUAYA", color: "#27AE60", style: "Primary" },
      { label: "Cegil", emoji: "💔", roleName: "💔 CEGIL", color: "#C2185B", style: "Danger" },
      { label: "Cogil", emoji: "💢", roleName: "💢 COGIL", color: "#8E44AD", style: "Danger" },
      { label: "HTS", emoji: "🌫️", roleName: "🌫️ HTS", color: "#5DADE2", style: "Primary" },
    ],
  },
  {
    key: "game",
    title: "🎮 CHOOSE YOUR GAME",
    description:
      "Tunjukkan game favoritmu dan temukan teman bermain yang memiliki minat serupa di Frostline!\n" +
      "Bergabunglah dengan komunitas gaming, temukan partner mabar, berbagi pengalaman, dan ciptakan keseruan bersama pemain lainnya. 🕹️\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "**HOW TO GET YOUR ROLE**\n" +
      "Klik tombol atau pilih menu role yang tersedia untuk mendapatkan role game pilihanmu.\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "Find your squad, play your game, and make every moment count! 🧊🎮",
    color: "#5DADE2",
    exclusive: false, // boleh pilih banyak game sekaligus
    roles: [
      { label: "MINECRAFT", emoji: "⛏️", roleName: "⛏️ MINECRAFT", color: "#1D8A4E", style: "Success" },
      { label: "ROBLOX", emoji: "🟥", roleName: "🟥 ROBLOX", color: "#CB4335", style: "Danger" },
      { label: "FREE FIRE", emoji: "🔥", roleName: "🔥 FREE FIRE", color: "#D77A28", style: "Primary" },
      { label: "MOBILE LEGENDS", emoji: "⚔️", roleName: "⚔️ MOBILE LEGENDS", color: "#5B2C83", style: "Secondary" },
      { label: "PUBG MOBILE", emoji: "🎯", roleName: "🎯 PUBG MOBILE", color: "#C9A227", style: "Primary" },
      { label: "VALORANT", emoji: "💜", roleName: "💜 VALORANT", color: "#C03975", style: "Secondary" },
      { label: "GENSHIN IMPACT", emoji: "🌌", roleName: "🌌 GENSHIN IMPACT", color: "#3FB89E", style: "Primary" },
      { label: "WUTHERING WAVES", emoji: "🌊", roleName: "🌊 WUTHERING WAVES", color: "#2E82B5", style: "Secondary" },
      { label: "CLASH OF CLANS", emoji: "🏰", roleName: "🏰 CLASH OF CLANS", color: "#953900", style: "Primary" },
      { label: "HONOR OF KINGS", emoji: "👑", roleName: "👑 HONOR OF KINGS", color: "#8E7209", style: "Secondary" },
      { label: "GROWTOPIA", emoji: "🌱", roleName: "🌱 GROWTOPIA", color: "#58D68D", style: "Primary" },
      { label: "DELTA FORCE", emoji: "🎮", roleName: "🎮 DELTA FORCE", color: "#85929E", style: "Secondary" },
      { label: "MAGIC CHESS", emoji: "🧩", roleName: "🧩 MAGIC CHESS", color: "#A88BC9", style: "Secondary" },
    ],
  },
  {
    key: "personality",
    title: "🎭 PERSONALITY ROLES",
    description:
      "Setiap orang memiliki karakter dan keunikan masing-masing. Tunjukkan kepribadianmu melalui role yang paling menggambarkan dirimu!\n" +
      "Mulai dari yang pendiam, humoris, random, hingga paling aktif dalam obrolan. Semua punya warna tersendiri di Frostline. 😉\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "**HOW TO GET YOUR ROLE**\n" +
      "Klik tombol atau pilih menu role yang tersedia untuk mendapatkan role sesuai kepribadianmu.\n" +
      "Different personalities, one community. 🧊💎",
    color: "#BB8FCE",
    exclusive: false, // boleh pilih beberapa sifat sekaligus
    roles: [
      { label: "COOL", emoji: "😎", roleName: "😎 COOL", color: "#2E86C1", style: "Primary" },
      { label: "FUNNY", emoji: "😂", roleName: "😂 FUNNY", color: "#F4D03F", style: "Secondary" },
      { label: "RANDOM", emoji: "🤪", roleName: "🤪 RANDOM", color: "#E67E22", style: "Primary" },
      { label: "COLD PERSON", emoji: "🥶", roleName: "🥶 COLD PERSON", color: "#5DADE2", style: "Secondary" },
      { label: "SWEET", emoji: "🥰", roleName: "🥰 SWEET", color: "#F1948A", style: "Primary" },
      { label: "CHAOTIC", emoji: "😈", roleName: "😈 CHAOTIC", color: "#922B21", style: "Danger" },
      { label: "HYPER", emoji: "🥳", roleName: "🥳 HYPER", color: "#D4AC0D", style: "Secondary" },
      { label: "SHY", emoji: "🫣", roleName: "🫣 SHY", color: "#D7BDE2", style: "Primary" },
      { label: "TALKATIVE", emoji: "🗣️", roleName: "🗣️ TALKATIVE", color: "#17A2B8", style: "Secondary" },
      { label: "QUIET", emoji: "🤫", roleName: "🤫 QUIET", color: "#85929E", style: "Primary" },
      { label: "INTROVERT", emoji: "🦋", roleName: "🦋 INTROVERT", color: "#9B6FB5", style: "Secondary" },
      { label: "EXTROVERT", emoji: "🌟", roleName: "🌟 EXTROVERT", color: "#F39C12", style: "Primary" },
      { label: "SMART", emoji: "🧠", roleName: "🧠 SMART", color: "#1ABC9C", style: "Secondary" },
      { label: "CREATIVE", emoji: "🎨", roleName: "🎨 CREATIVE", color: "#D252E1", style: "Primary" },
      { label: "CONFIDENT", emoji: "💅", roleName: "💅 CONFIDENT", color: "#C2185B", style: "Secondary" },
      { label: "SLEEPYHEAD", emoji: "💤", roleName: "💤 SLEEPYHEAD", color: "#5B6D82", style: "Primary" },
    ],
  },
  {
    key: "domicile",
    title: "🌍 DOMICILE ROLES",
    description:
      "Setiap anggota datang dari daerah yang berbeda. Kenalkan asal daerahmu dan jadilah bagian dari komunitas Frostline yang penuh keberagaman!\n" +
      "Temukan teman baru dari berbagai kota, perluas pertemanan, dan bangun koneksi tanpa batas. 🗺️\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "**HOW TO GET YOUR ROLE**\n" +
      "Klik tombol atau pilih menu role yang tersedia untuk mendapatkan role sesuai domisilimu.\n" +
      "Different places, endless connections. 🧊💎",
    color: "#58D68D",
    exclusive: true, // cuma boleh 1 domisili aktif
    // Domisili per PROVINSI (38 provinsi), dikelompokkan per pulau.
    // Tiap pulau dikirim sebagai pesan terpisah (batas tombol 1 pesan Discord).
    groups: [
      {
        title: "🏝️ Pulau Sumatra",
        roles: [
          { label: "ACEH", emoji: "🏝️", roleName: "🏝️ ACEH", color: "#58D68D", style: "Primary" },
          { label: "SUMATERA UTARA", emoji: "🌴", roleName: "🌴 SUMATERA UTARA", color: "#58D68D", style: "Secondary" },
          { label: "SUMATERA BARAT", emoji: "🏞️", roleName: "🏞️ SUMATERA BARAT", color: "#58D68D", style: "Primary" },
          { label: "RIAU", emoji: "🌿", roleName: "🌿 RIAU", color: "#58D68D", style: "Secondary" },
          { label: "KEPULAUAN RIAU", emoji: "🏖️", roleName: "🏖️ KEPULAUAN RIAU", color: "#58D68D", style: "Primary" },
          { label: "JAMBI", emoji: "🌳", roleName: "🌳 JAMBI", color: "#58D68D", style: "Secondary" },
          { label: "SUMATERA SELATAN", emoji: "🌋", roleName: "🌋 SUMATERA SELATAN", color: "#58D68D", style: "Primary" },
          { label: "BANGKA BELITUNG", emoji: "🏝️", roleName: "🏝️ BANGKA BELITUNG", color: "#58D68D", style: "Secondary" },
          { label: "BENGKULU", emoji: "🌊", roleName: "🌊 BENGKULU", color: "#58D68D", style: "Primary" },
          { label: "LAMPUNG", emoji: "🌾", roleName: "🌾 LAMPUNG", color: "#58D68D", style: "Secondary" },
        ],
      },
      {
        title: "🏝️ Pulau Jawa",
        roles: [
          { label: "DKI JAKARTA", emoji: "🏙️", roleName: "🏙️ DKI JAKARTA", color: "#5DADE2", style: "Primary" },
          { label: "JAWA BARAT", emoji: "🏔️", roleName: "🏔️ JAWA BARAT", color: "#5DADE2", style: "Secondary" },
          { label: "BANTEN", emoji: "🌾", roleName: "🌾 BANTEN", color: "#5DADE2", style: "Primary" },
          { label: "JAWA TENGAH", emoji: "🏯", roleName: "🏯 JAWA TENGAH", color: "#5DADE2", style: "Secondary" },
          { label: "DI YOGYAKARTA", emoji: "🎭", roleName: "🎭 DI YOGYAKARTA", color: "#5DADE2", style: "Primary" },
          { label: "JAWA TIMUR", emoji: "🌆", roleName: "🌆 JAWA TIMUR", color: "#5DADE2", style: "Secondary" },
        ],
      },
      {
        title: "🏝️ Bali & Nusa Tenggara",
        roles: [
          { label: "BALI", emoji: "🌺", roleName: "🌺 BALI", color: "#EC7063", style: "Primary" },
          { label: "NUSA TENGGARA BARAT", emoji: "🏝️", roleName: "🏝️ NUSA TENGGARA BARAT", color: "#EC7063", style: "Secondary" },
          { label: "NUSA TENGGARA TIMUR", emoji: "🌊", roleName: "🌊 NUSA TENGGARA TIMUR", color: "#EC7063", style: "Primary" },
        ],
      },
      {
        title: "🏝️ Pulau Kalimantan",
        roles: [
          { label: "KALIMANTAN BARAT", emoji: "🌳", roleName: "🌳 KALIMANTAN BARAT", color: "#27AE60", style: "Primary" },
          { label: "KALIMANTAN TENGAH", emoji: "🌿", roleName: "🌿 KALIMANTAN TENGAH", color: "#27AE60", style: "Secondary" },
          { label: "KALIMANTAN SELATAN", emoji: "🏞️", roleName: "🏞️ KALIMANTAN SELATAN", color: "#27AE60", style: "Primary" },
          { label: "KALIMANTAN TIMUR", emoji: "🏙️", roleName: "🏙️ KALIMANTAN TIMUR", color: "#27AE60", style: "Secondary" },
          { label: "KALIMANTAN UTARA", emoji: "🌴", roleName: "🌴 KALIMANTAN UTARA", color: "#27AE60", style: "Primary" },
        ],
      },
      {
        title: "🏝️ Pulau Sulawesi",
        roles: [
          { label: "SULAWESI UTARA", emoji: "🌴", roleName: "🌴 SULAWESI UTARA", color: "#F5B041", style: "Primary" },
          { label: "SULAWESI TENGAH", emoji: "🏞️", roleName: "🏞️ SULAWESI TENGAH", color: "#F5B041", style: "Secondary" },
          { label: "SULAWESI SELATAN", emoji: "🌊", roleName: "🌊 SULAWESI SELATAN", color: "#F5B041", style: "Primary" },
          { label: "SULAWESI TENGGARA", emoji: "🌺", roleName: "🌺 SULAWESI TENGGARA", color: "#F5B041", style: "Secondary" },
          { label: "GORONTALO", emoji: "🌻", roleName: "🌻 GORONTALO", color: "#F5B041", style: "Primary" },
          { label: "SULAWESI BARAT", emoji: "🏝️", roleName: "🏝️ SULAWESI BARAT", color: "#F5B041", style: "Secondary" },
        ],
      },
      {
        title: "🏝️ Maluku & Papua",
        roles: [
          { label: "MALUKU", emoji: "🌴", roleName: "🌴 MALUKU", color: "#AF7AC5", style: "Primary" },
          { label: "MALUKU UTARA", emoji: "🏝️", roleName: "🏝️ MALUKU UTARA", color: "#AF7AC5", style: "Secondary" },
          { label: "PAPUA", emoji: "🏞️", roleName: "🏞️ PAPUA", color: "#AF7AC5", style: "Primary" },
          { label: "PAPUA BARAT", emoji: "🌊", roleName: "🌊 PAPUA BARAT", color: "#AF7AC5", style: "Secondary" },
          { label: "PAPUA TENGAH", emoji: "🏔️", roleName: "🏔️ PAPUA TENGAH", color: "#AF7AC5", style: "Primary" },
          { label: "PAPUA PEGUNUNGAN", emoji: "⛰️", roleName: "⛰️ PAPUA PEGUNUNGAN", color: "#AF7AC5", style: "Secondary" },
          { label: "PAPUA SELATAN", emoji: "🌿", roleName: "🌿 PAPUA SELATAN", color: "#AF7AC5", style: "Primary" },
          { label: "PAPUA BARAT DAYA", emoji: "🌅", roleName: "🌅 PAPUA BARAT DAYA", color: "#AF7AC5", style: "Secondary" },
        ],
      },
    ],
  },
];
