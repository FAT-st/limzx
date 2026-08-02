# Bot WhatsApp Asisten + Panel Web

Bot WhatsApp serbaguna dengan auto-reply berbasis kata kunci, dikontrol lewat panel web sederhana. Pakai library **Baileys** — tidak butuh Chrome/Puppeteer, jadi ringan dan bisa jalan di HP (Termux), PC, atau VPS murah.

## Fitur
- Login WhatsApp via scan QR (langsung dari panel web, tanpa perlu buka terminal)
- Auto-reply berdasarkan kata kunci (bisa ditambah/edit/hapus lewat panel)
- Command bawaan: `!help` / `!menu` (lihat daftar kata kunci), `!jam` (cek waktu sekarang)
- Log pesan masuk & keluar real-time di panel
- Tombol logout untuk ganti nomor WhatsApp

## Cara Install & Jalankan

1. Pastikan sudah install **Node.js versi 18 ke atas**. Cek dengan:
   ```
   node -v
   ```

2. Masuk ke folder proyek, lalu install dependencies:
   ```
   cd whatsapp-bot
   npm install
   ```

3. Jalankan bot:
   ```
   npm start
   ```

4. Buka browser ke:
   ```
   http://localhost:3000
   ```

5. Scan QR code yang muncul di panel pakai WhatsApp di HP kamu:
   **WhatsApp > Perangkat Tertaut > Tautkan Perangkat**

6. Setelah status berubah jadi "Tersambung ✅", bot langsung aktif membalas pesan sesuai aturan yang ada.

## Mengatur Auto-Reply

Buka panel, di bagian **Aturan Auto-Reply**:
- Isi kolom kiri = kata kunci (contoh: `harga`)
- Isi kolom kanan = balasan otomatis
- Klik **+ Tambah Aturan** untuk menambah baris baru
- Klik **💾 Simpan** setelah selesai edit

Bot akan mencocokkan kata kunci ini terhadap pesan yang masuk (tidak case-sensitive, dan cukup mengandung kata kunci, tidak harus sama persis).

## Deploy 24 Jam

Supaya bot tetap aktif terus-menerus, jalankan di salah satu:
- **PC/laptop yang selalu menyala**, pakai `pm2` supaya otomatis restart kalau crash:
  ```
  npm install -g pm2
  pm2 start server.js --name wa-bot
  ```
- **VPS murah** (contoh: DigitalOcean, Contabo, dsb) — install Node.js lalu jalankan sama seperti di atas
- **Termux di HP Android** — bisa juga, tapi HP harus selalu menyala & terhubung internet

## Catatan Penting

- Jangan pakai nomor WhatsApp utama untuk eksperimen awal — sebaiknya pakai nomor cadangan dulu.
- File sesi login tersimpan di folder `auth_info/` — jangan dibagikan ke orang lain, karena itu setara dengan akses penuh ke akun WhatsApp kamu.
- WhatsApp bisa membatasi/blokir akun yang mengirim pesan otomatis dalam jumlah besar (broadcast massal ke banyak nomor asing) — auto-reply ke chat masuk relatif lebih aman dibanding broadcast keluar.
