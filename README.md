# HANZPIW OFFICIAL

Static site + 1 serverless function (Vercel).

## Deploy
1. Push folder ini ke GitHub → Import di Vercel (tanpa build command).
2. Visitor counter (Firebase Realtime Database): isi env `FIREBASE_SERVICE_ACCOUNT` (isi JSON service account, 1 baris) dan `FIREBASE_DATABASE_URL`, lalu redeploy. Data tersimpan di `stats/visits`. Fallback: Upstash Redis / `REDIS_URL`. Tanpa storage counter menampilkan "—".
3. Isi link WhatsApp di `assets/app.js` → `CONFIG` (`wa_ann`, `wa_channel`).
4. Tambah pengumuman: edit array `UPDATES` di `assets/app.js`.
5. Domain di `index.html` memakai `website-hanzpiw.vercel.app`; ganti jika berbeda.
