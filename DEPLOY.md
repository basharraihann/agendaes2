# Agenda Pimpinan — catatan pasang & deploy

Laravel 12 + Inertia + React (satu proyek). React di-build di laptop; server cukup PHP ≥ 8.2 + MySQL, tidak perlu Node.

## Jalankan di laptop (Laragon)

```
composer install
npm install
copy .env.example .env      # lalu isi DB_*, APP_TIMEZONE=Asia/Jakarta
php artisan key:generate
php artisan migrate --seed
php artisan db:seed --class=DemoAgendaSeeder   # opsional: data contoh
npm run build               # atau `npm run dev` saat mengubah tampilan
php artisan serve
```

Akun awal dari seeder: `admin`, `ses` (viewer), `tu-sesmenko` (jadwalkan rapat lintas unit), `tu-mkdi`, `tu-hks`, `tu-sdmo`, `tu-uhm`, `tu-kbmn`, `tu-inspektorat`.
Kata sandi awal = `SEED_PASSWORD` di `.env` (bawaan `pangan2026`). **Ganti semua dari menu Admin › Akun sebelum dipakai.**

Seeder tidak mengubah akun yang sudah ada. Untuk mereset kata sandi akun lama ke kata sandi awal: `php artisan akun:sandi-awal --semua` (semua kecuali admin) atau `php artisan akun:sandi-awal tu-mkdi tu-hks` (akun tertentu).
Nama pejabat dari seeder masih sementara — isi nama asli di menu Admin › Unit & Pejabat.

## Deploy ke Hostinger (hPanel)

1. **Build di laptop:** `npm run build` lalu `composer install --no-dev --optimize-autoloader`.
2. **Buat subdomain & database** di hPanel (Domains › Subdomains, Databases › MySQL). Catat nama DB, user, kata sandi.
3. **Unggah** seluruh folder proyek ke folder subdomain (mis. `public_html/agenda/`), termasuk `vendor/` dan `public/build/`.
   Tidak perlu `node_modules/`. File `.htaccess` di root proyek meneruskan semua permintaan ke `public/`.
4. **Buat `.env` di server** (salin dari `.env.example`):
   `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://agenda.domainanda.go.id`, `APP_TIMEZONE=Asia/Jakarta`,
   `DB_CONNECTION=mysql` + `DB_HOST/DB_DATABASE/DB_USERNAME/DB_PASSWORD` dari hPanel, `SEED_PASSWORD=<kata sandi sementara yang kuat>`.
5. **Lewat SSH** (hPanel › Advanced › SSH Access), di folder proyek:
   ```
   php artisan key:generate
   php artisan migrate --seed --force
   php artisan config:cache && php artisan route:cache && php artisan view:cache
   ```
6. Pastikan `storage/`, `bootstrap/cache/`, dan `public/uploads/` bisa ditulis (izin 775).
7. **Aktifkan HTTPS** (hPanel › Security › SSL). Wajib untuk PWA (pasang aplikasi) dan push notification.
8. **Kunci push notification:** jalankan `php artisan agenda:vapid`, salin `VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY`
   ke `.env` server, isi `VAPID_SUBJECT="mailto:<email admin>"`, lalu `php artisan config:cache`.
   Jangan ganti kunci setelah dipakai: semua perangkat harus mengaktifkan notifikasi ulang.
9. **Cron job pengingat 07.00** (hPanel › Advanced › Cron Jobs), setiap menit:
   ```
   cd /home/<user>/public_html/agenda && php artisan schedule:run >> /dev/null 2>&1
   ```
   Pengingat dikirim Senin–Jumat pukul 07.00 WIB ke TU yang agenda pimpinannya hari itu belum diisi.
   Uji tanpa mengirim: `php artisan agenda:ingatkan --dry`.

### Update berikutnya (lewat git)
`public/build/` ikut masuk git karena server tidak punya Node. **Selalu `npm run build` sebelum commit**,
kalau tidak, server tetap menjalankan tampilan lama.

Di laptop:
```
npm run build
git add -A && git commit -m "…" && git push
```
Di server (SSH):
```
git pull
php artisan migrate --force          # bila ada migrasi baru
php artisan optimize:clear && php artisan config:cache
```
Jangan pernah ada file `public/hot` di server (file itu hanya muncul saat `npm run dev` dan tidak ikut git).

## Fitur tambahan

- **Mode layar TV:** buka `https://<domain>/tv` di TV/monitor (tanpa login), tekan "Layar penuh". Layar berganti
  otomatis tiap 20 detik: posisi sekarang → jadwal hari ini → jadwal besok.
- **Jadwalkan rapat (TU Sesmenko):** Dashboard › "Cari waktu & jadwalkan rapat" › tombol "Jadwalkan" pada jam yang
  tersedia. Rapat masuk ke agenda semua peserta; batalkan dari detail agenda di Kalender.
- **Riwayat perubahan:** menu "Riwayat perubahan". TU melihat unitnya sendiri; admin/Sesmenko/pemantau semua unit.
- **PWA & pengingat:** di HTTPS muncul tombol "Pasang aplikasi" dan (untuk TU) "Pengingat pagi" di sidebar.
  iPhone: push hanya jalan setelah aplikasi dipasang ke layar utama (iOS 16.4+).

### Catatan lokal (Laragon, Windows)
- PWA & push butuh HTTPS: aktifkan SSL di Laragon (Menu › Apache › SSL › Enabled) lalu buka `https://agendaes2.test`.
- Agar push bisa dikirim, PHP perlu variabel lingkungan Windows
  `OPENSSL_CONF=C:\laragon\bin\php\php-8.3.28-Win32-vs16-x64\extras\ssl\openssl.cnf`, lalu restart Laragon.
  Di Hostinger (Linux) tidak perlu.

## Cara kerja status

- Status dihitung di browser dari agenda + jam WIB, jadi berganti sendiri tanpa menunggu server; data diambil ulang tiap ±30 detik.
- Tidak ada agenda hari itu → **Belum diisi** (tidak dianggap di kantor).
- Agenda berjam yang sedang berlangsung menang; lalu agenda seharian di luar (dinas/cuti); selain itu **Di kantor**.
- Agenda tanpa jam selesai dianggap 2 jam. Status berdasarkan agenda, bukan absensi.
