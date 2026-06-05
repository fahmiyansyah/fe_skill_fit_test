# RT Admin FE - Frontend

Panduan ini menjelaskan cara menjalankan frontend React + Vite secara lokal dan menyambungkannya ke backend Laravel.

## Gambaran Singkat

Frontend ini dipakai untuk:

- login admin
- master user, penghuni, rumah, fee type, dan kategori pengeluaran
- tagihan bulanan
- pembayaran
- pengeluaran
- laporan

Stack utama:

- React `19`
- Vite `8`
- React Router `7`

## Prasyarat

Pastikan sudah terpasang:

- `Node.js`
- `npm`
- backend Laravel sudah siap dijalankan
- `XAMPP` sudah aktif untuk kebutuhan backend

Catatan:

- frontend default berjalan di `http://localhost:5173`
- frontend harus diarahkan ke backend lokal, biasanya `http://127.0.0.1:8000`

## 1. Pastikan Backend Sudah Jalan

Sebelum menjalankan frontend, backend harus aktif lebih dulu.

Pastikan backend Laravel:

- database MySQL XAMPP sudah siap
- `php artisan migrate --seed` sudah dijalankan
- backend aktif di:

```txt
http://127.0.0.1:8000
```

Jika backend belum siap, ikuti panduan di README backend terlebih dahulu.

## 2. Install Dependency Frontend

Masuk ke folder frontend:

```bash
cd fe_skill_fit_test
```

Install dependency:

```bash
npm install
```

## 3. Setup File `.env`

Di project ini belum tersedia `.env.example`, jadi buat file `.env` manual di folder `fe_skill_fit_test`.

Isi yang direkomendasikan:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_EMAIL=admin@rt.local
VITE_API_PASSWORD=password
```

Penjelasan:

- `VITE_API_BASE_URL`
  URL backend Laravel lokal
- `VITE_API_EMAIL`
  akun default untuk testing login
- `VITE_API_PASSWORD`
  password akun default untuk testing login

Catatan:

- `VITE_API_EMAIL` dan `VITE_API_PASSWORD` tidak wajib untuk build, tapi berguna sebagai referensi akun default lokal
- yang paling penting adalah `VITE_API_BASE_URL`

## 4. Jalankan Frontend

Jalankan:

```bash
npm run dev
```

Frontend akan aktif di:

```txt
http://localhost:5173
```

Jika port itu sedang dipakai, Vite bisa memakai port lain dan akan menampilkan URL-nya di terminal.

## 5. Login Aplikasi

Gunakan akun hasil seeder backend:

- email: `admin@rt.local`
- password: `password`

Frontend akan memanggil endpoint:

- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/logout`

Token login disimpan di browser dan dipakai ulang selama masih valid.

## 6. Alur Menjalankan FE + BE Secara Lokal

Urutan yang disarankan:

1. Jalankan `Apache` dan `MySQL` di XAMPP
2. Jalankan backend Laravel di `http://127.0.0.1:8000`
3. Masuk ke folder `fe_skill_fit_test`
4. Pastikan `.env` frontend mengarah ke backend yang benar
5. Jalankan `npm run dev`
6. Buka `http://localhost:5173`

## 7. Jika Ingin Build Production

Untuk memastikan frontend lolos build:

```bash
npm run build
```

Jika ingin preview hasil build:

```bash
npm run preview
```

## Troubleshooting

### 1. Login gagal atau data tidak tampil

Cek hal berikut:

- backend Laravel benar-benar aktif
- `VITE_API_BASE_URL` benar
- database backend sudah di-migrate dan di-seed
- akun `admin@rt.local / password` tersedia

### 2. Error CORS

Jika browser menolak request ke backend:

- pastikan backend mengizinkan origin frontend
- origin umum frontend adalah `http://localhost:5173`
- setelah ubah config backend, jalankan:

```bash
php artisan config:clear
```

### 3. Halaman kosong atau request 401

Cek:

- token lama di browser mungkin sudah tidak valid
- lakukan logout lalu login lagi
- atau hapus local storage browser untuk aplikasi ini

### 4. Upload file gagal

Upload file di frontend bergantung pada backend.

Pastikan backend:

- aktif
- route upload bisa diakses
- `php artisan storage:link` sudah dijalankan

## Ringkasan Command

```bash
cd fe_skill_fit_test
npm install
npm run dev
```

## Contoh Isi `.env`

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_API_EMAIL=admin@rt.local
VITE_API_PASSWORD=password
```
