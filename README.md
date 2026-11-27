# SikatHalus

Fondasi MVP menggunakan Next.js App Router, TypeScript, Tailwind CSS v4, Supabase Auth, PostgreSQL, PostGIS, RLS, dan Supabase Storage.

## Struktur utama

- `src/app`: halaman berbahasa Indonesia, form auth, callback, dan area customer/mitra/admin.
- `src/lib/supabase/server.ts`: klien Supabase SSR berbasis cookie.
- `src/lib/auth`: tipe role dan pemeriksaan akses server.
- `proxy.ts`: menjaga sesi cookie Supabase tetap diperbarui di request Next.js.
- `supabase/migrations`: skema awal, trigger, fungsi PostGIS, Storage buckets, dan kebijakan RLS.
- `.env.example`: nama konfigurasi publik Supabase dan rahasia server.

## Menjalankan lokal

1. Pasang Node.js 20.9 atau lebih baru.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env.local`, lalu isi URL dan publishable key dari proyek Supabase. Atur `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
4. Terapkan `supabase/migrations/202611200001_initial_schema.sql`, lalu `supabase/migrations/202611250001_product_checkout.sql` melalui Supabase SQL Editor (urutannya penting), atau gunakan Supabase CLI: `npx supabase login`, `npx supabase link --project-ref <project-ref>`, lalu `npx supabase db push`.
5. Di pengaturan Supabase Auth, masukkan `http://localhost:3000/auth/callback` ke daftar URL redirect yang diizinkan dan aktifkan konfirmasi email.
6. Jalankan `npm run dev`, lalu buka `http://localhost:3000`.

Untuk memberi akses admin pertama, buat akun lewat aplikasi dahulu, lalu jalankan query berikut di SQL Editor memakai email akun tersebut:

```sql
update public.users u
set role = 'admin'
from auth.users a
where a.id = u.id and a.email = 'email-admin@example.com';
```

Dashboard admin tersedia di `/admin`. Di sana admin dapat memeriksa pendaftaran mitra, mengelola produk/kategori, serta memperbarui pesanan jasa dan toko. Produk yang ditambahkan lewat admin akan tampil di katalog setelah diaktifkan.

Checkout toko menyimpan pesanan dengan status menunggu pembayaran. Admin perlu mengisi ongkos kirim dan mencentang konfirmasi ongkir sebelum tombol bayar tersedia. Untuk mengaktifkan Midtrans sandbox, isi `MIDTRANS_SERVER_KEY` dengan Server Key sandbox dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local` (keduanya rahasia server-only). Atur URL notifikasi Midtrans ke `/api/payments/midtrans/notification` pada URL publik aplikasi, kemudian mulai ulang `npm run dev` setelah mengubah `.env.local`.

Permintaan pendaftaran mitra dimulai dengan baris `partners` berstatus `pending`. Saat admin mengubah status menjadi `verified`, trigger otomatis mengubah role pemilik akun menjadi `partner`. Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di variabel `NEXT_PUBLIC_*` atau di kode klien.

## Catatan data

- Role awal semua akun adalah `customer`; pengguna tidak dapat memilih `partner` atau `admin` saat mendaftar.
- Mitra hanya dapat dilihat publik jika berstatus `verified`.
- Rating dan jumlah ulasan dihitung oleh trigger dari ulasan pesanan selesai.
- Foto menggunakan bucket publik agar dapat tampil di katalog; unggahan tetap dibatasi berdasarkan pemilik mitra/admin.
- Bayar di tempat dibatasi untuk pesanan jasa metode antar sendiri. Pesanan produk memakai Midtrans.
