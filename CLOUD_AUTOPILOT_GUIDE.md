# ToonForge Studio — Panduan Cloud Autopilot 24/7 (100% Gratis, Komputer Boleh Mati!)

Dengan **GitHub Actions**, server cloud gratis milik GitHub otomatis menyala setiap hari jam **20:00 WIB** (*US Morning Prime Time*), membuat 1 video kartun 3D Pixar anak 5 menit yang selalu baru, dan langsung meng-upload ke channel YouTube **ViraToon** — tanpa PC Anda harus hidup!

---

## Langkah 1 (PENTING): Publish OAuth App Agar Token YouTube Tidak Expired 7 Hari
1. Buka **https://console.cloud.google.com/auth/audience** (pastikan project **`ToonForge YouTube`** aktif).
2. Klik tombol **`PUBLISH APP`** → **`CONFIRM`** (*status berubah dari Testing ke In Production — tetap 100% GRATIS!*).
3. Di **http://localhost:3456** (Tab 5), klik **`Disconnect`** lalu klik **`Connect YouTube Account`** 1 kali lagi agar mendapatkan `refresh_token` permanen yang tidak kadaluarsa tiap 7 hari.

---

## Langkah 2: (Opsional) Pasang Logo Channel ViraToon untuk Cloud
- Taruh file logo bulat Anda dengan nama persis **`E:\toonforge-studio\assets\channel-logo.png`** (atau `.jpg`).
- Saat jalan di cloud, logo ini otomatis tampil di **pojok kiri atas sepanjang video (`0:00–5:00`)**!

---

## Langkah 3: Upload Proyek ke Repository **PRIVATE** GitHub (Gratis)
1. Buat akun gratis di **https://github.com** lalu klik **`+` → `New repository`**.
2. Isi nama repo: **`toonforge-viratoon`**, pilih **`Private`** *(wajib Private)*, lalu klik **`Create repository`**.
3. Buka PowerShell di `E:\toonforge-studio` dan jalankan:
   ```powershell
   cd E:\toonforge-studio
   git init
   git add .
   git commit -m "Initial ToonForge Cloud Autopilot"
   git branch -M main
   git remote add origin https://github.com/<USERNAME-GITHUB-ANDA>/toonforge-viratoon.git
   git push -u origin main
   ```
   *(Tenang: file `.toonforge-autopilot.json` dan `.toonforge-youtube-auth.json` sudah masuk `.gitignore`, jadi tidak akan ter-upload ke kode repo).*

---

## Langkah 4: Masukkan 5 Secret Rahasia di GitHub
1. Di PC Anda, jalankan perintah ini di `E:\toonforge-studio` untuk melihat 5 nilai secret Anda secara lokal:
   ```powershell
   node server/show-cloud-secrets.js
   ```
2. Di halaman repo GitHub Anda, buka **Settings → Secrets and variables → Actions → `New repository secret`** dan masukkan ke-5 secret ini:
   - `HF_TOKEN`
   - `GEMINI_API_KEY`
   - `YOUTUBE_CLIENT_ID`
   - `YOUTUBE_CLIENT_SECRET`
   - `YOUTUBE_REFRESH_TOKEN`

---

## Langkah 5: Tes Jalan 1 Klik dari Browser / HP!
1. Di repo GitHub Anda, klik tab **`Actions`**.
2. Klik workflow **`Daily 5-Min 3D Kids Cartoon Auto-Publisher`**.
3. Klik **`Run workflow`** → pilih `duration_mode: full` (atau `sample` untuk tes cepat 20 detik), lalu klik **`Run workflow`**.
4. Selesai! Mulai besok dan seterusnya, **setiap hari jam 20:00 WIB**, GitHub Actions akan otomatis membuat & meng-upload 1 kartun 5 menit unik ke channel **ViraToon** meskipun komputer Anda mati total!
