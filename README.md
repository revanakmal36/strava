# Strava Live Coach & Grafik Analyzer (Siap Deploy Gratis ke Vercel)

Paket full-stack siap *deploy* yang menghubungkan **Bedah & Simulator Grafik Strava** langsung ke akun Strava Anda menggunakan **Strava API v3 (OAuth 2.0)** — tanpa perlu setup database terpisah (token disimpan terenkripsi AES-256-GCM di *HttpOnly cookie*).

## Fitur Utama
- **Connect with Strava (OAuth 2.0):** Login aman melalui halaman resmi Strava dan auto-refresh token.
- **Sinkronisasi Aktivitas Terbaru:** Menarik daftar aktivitas terbaru (`/api/activities`) beserta *streams* detik-per-detik Pace, Kadens, Elevasi, dan Splits (`/api/activity-detail`).
- **Saran Pelatih Otomatis:** Mengelompokkan hasil latihan ke **Harus Diperbaiki**, **Perlu Ditingkatkan**, dan **Harus Dipertahankan** berbasis standar GPS.gov & jurnal biomekanika NIH/PMC.
- **Tetap Mendukung Mode Offline/Manual:** Impor GPX/CSV/JSON, input cepat, dan perekam GPS browser.

## Cara Deploy Gratis (5 Menit)

### Langkah 1 — Upload ke GitHub & Deploy ke Vercel
1. Ekstrak folder `strava-live-coach-vercel` ini dan unggah ke repositori baru di **GitHub**.
2. Buka [vercel.com](https://vercel.com), login dengan GitHub, klik **Add New → Project**, lalu pilih repositori tersebut.
3. Klik **Deploy** terlebih dahulu agar Anda mendapat domain Vercel Anda (contoh: `strava-coach-anda.vercel.app`).

### Langkah 2 — Daftar Aplikasi API di Strava
1. Buka [strava.com/settings/api](https://www.strava.com/settings/api) (login akun Strava Anda).
2. Isi formulir *My API Application*:
   - **Application Name:** `Strava Live Coach` (bebas)
   - **Website:** `https://strava-coach-anda.vercel.app`
   - **Authorization Callback Domain:** `strava-coach-anda.vercel.app` *(tanpa `https://` dan tanpa garis miring)*
3. Salin **Client ID** dan **Client Secret** yang muncul.

### Langkah 3 — Pasang Environment Variables di Vercel
1. Di dashboard proyek Vercel Anda, buka **Settings → Environment Variables**.
2. Tambahkan 3 variabel berikut:
   - `STRAVA_CLIENT_ID` = *(Client ID dari Strava)*
   - `STRAVA_CLIENT_SECRET` = *(Client Secret dari Strava)*
   - `SESSION_SECRET` = *(string acak bebas minimal 32 karakter)*
3. Klik **Redeploy** di tab **Deployments**.

### Langkah 4 — Buka Link di HP atau Laptop
Buka `https://strava-coach-anda.vercel.app`, masuk ke tab **Live & Coach**, lalu klik **Hubungkan Akun Strava**. Setiap kali selesai berlari di Strava, cukup klik **Sinkronkan Sekarang** untuk langsung membedah grafik dan melihat saran latihan Anda!
