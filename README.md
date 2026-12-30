# Discord Setup Bot

Bot sederhana untuk otomatis bikin **category & channel** di server Discord kamu, yang nanti tinggal kamu isi sendiri.

## Cara Pakai

### 1. Buat Bot di Discord Developer Portal
1. Buka https://discord.com/developers/applications
2. Klik **New Application**, kasih nama bebas
3. Masuk tab **Bot** → klik **Reset Token** → copy token-nya (SIMPAN BAIK-BAIK, jangan dishare ke siapa pun)
4. Di tab **Bot**, scroll ke **Privileged Gateway Intents**, aktifkan:
   - MESSAGE CONTENT INTENT
5. Masuk tab **OAuth2 > URL Generator**:
   - Centang **bot**
   - Di permission, centang: **Manage Channels**, **Send Messages**, **View Channels**
   - Copy link yang muncul di bawah, buka di browser, pilih server kamu, klik **Authorize**

### 2. Install & Jalankan
```bash
npm install
cp .env.example .env
```
Buka file `.env`, isi `DISCORD_TOKEN` dengan token bot kamu tadi.

Jalankan bot:
```bash
npm start
```

### 3. Pakai di Server
Ketik di channel mana saja (kamu harus jadi Administrator):
```
!setup
```
Bot akan otomatis bikin semua category & channel sesuai yang ada di `structure.js`.

## Edit Struktur Channel
Buka file **structure.js** — di situ kamu bisa:
- Ganti nama category
- Tambah/hapus channel
- Atur mana yang channel teks (`"text"`) atau voice (`"voice"`)

Setelah diedit, restart bot (`npm start` lagi), lalu jalankan `!setup` lagi di server. Bot otomatis skip category/channel yang namanya sudah ada, jadi gak bakal dobel.

## Catatan
- Bot butuh role dengan permission **Manage Channels** di server
- Role bot harus ada di atas urutan yang wajar (biasanya otomatis oke saat invite lewat OAuth2 link di atas)
- Jangan pernah share isi file `.env` atau token bot ke orang lain
