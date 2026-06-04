# RT Admin FE

Setup frontend untuk studi kasus administrasi RT dengan fokus pada struktur yang rapi, reusable, dan siap disambungkan ke backend API.

## Yang sudah dibuat

- Layout admin modular dengan navigasi untuk `Overview`, `Penghuni`, `Rumah`, `Pembayaran`, `Pengeluaran`, dan `Laporan`.
- Komponen reusable untuk `DataTable`, form renderer berbasis config, section card, status badge, metric card, dan chart.
- Mock relational datastore yang mengikuti kebutuhan domain rumah, penghuni, assignment rumah, fee type, pembayaran, dan pengeluaran.
- Generator billing tahunan dari data penghuni aktif per rumah.
- Helper generik CRUD: `src/lib/api/createCrudResource.js`.
- Helper lifecycle hooks: `src/lib/api/createLifecycleManager.js`.
- Registry resource API untuk persiapan backend: `src/lib/api/resourceRegistry.js`.

## Struktur utama

```txt
src/
  app/                  state utama aplikasi
  components/
    layout/             shell aplikasi
    shared/             workspace reusable
    ui/                 primitive reusable
  config/               navigation config
  data/                 mock seed data
  features/             halaman per modul
  lib/
    api/                helper CRUD + lifecycle hook
    billing.js          generator billing/report
    formatters.js       formatter util
```

## Jalankan project

```bash
npm run dev
```

## Catatan next step backend

- Ganti source `useCommunityAdminData` dari mock state ke fetch API.
- Setiap model backend bisa didaftarkan ke `resourceRegistry`.
- Endpoint CRUD generik bisa memanfaatkan pola resource yang sama.
- Business logic khusus seperti generate bill, pelunasan multi-detail, dan validasi assignment rumah bisa dibuat sebagai custom endpoint atau hook server-side.
