# Church Room Booking

Frontend reservasi ruangan Gereja Paroki St. Yohanes Rasul, dibuat dengan Next.js dan komponen shadcn/ui.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka [http://127.0.0.1:3000](http://127.0.0.1:3000).

Salin `.env.example` ke `.env.local`, lalu isi URL project dan publishable key Supabase. Jangan gunakan atau menaruh service-role key di browser.

## Alur yang tersedia

- Publik: jelajahi ruang, pilih tanggal dan waktu, kirim permintaan, lalu lacak status.
- Admin: dashboard, kalender, tinjau reservasi, kelola ruang dan pemohon, serta pengaturan gereja.
- Data ruang dan reservasi pada frontend ini masih disimpan di `localStorage`.

Masuk staf menggunakan Supabase Auth. Akses dashboard hanya diberikan jika sesi valid memiliki baris aktif pada `public.profiles`; RLS mengizinkan akun membaca profilnya sendiri. Tidak ada pendaftaran publik di halaman login. Setelah mengundang pengguna di Supabase Auth, pengelola project harus membuat baris profil admin untuk user tersebut sebelum ia dapat masuk.

