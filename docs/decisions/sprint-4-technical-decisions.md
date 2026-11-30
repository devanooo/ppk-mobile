# Keputusan Teknis Sprint 4

Tanggal: 30 November 2026
Status: keputusan final PM untuk pekerjaan Sprint 4
Acuan: `docs/sprints/sprint-4.md`, `docs/database/firestore-schema.md`, `.github/CODEOWNERS`

Dokumen ini mencatat keputusan yang sudah final dan hal yang masih menunggu konfirmasi. Bila dokumen ini berbeda dengan perencanaan Sprint 4 sebelumnya, keputusan di sini yang berlaku untuk pekerjaan Sprint 4. Dokumen sprint lama tetap disimpan sebagai riwayat.

## 1. Ownership

| Kode | Nama | Fokus Sprint 4 |
|---|---|---|
| PM | Anggi (@anggitakirana) | Dokumentasi, kontrak data, Security Rules, koordinasi, QA integrasi |
| P1 | Dehar (@21d4n) | Role Aslab, administrasi laboratorium dan kelas, dashboard, fondasi data dan auth |
| P2 | Nashwa (@nashwanashwa) | Operasional Asprak, sesi, presensi, izin, rekap, navbar, Map Praktikan |
| P3 | Devano (@devanooo) | Denda, pembayaran Midtrans melalui Vercel, AI, notifikasi, design system |

Keputusan final:

1. Vertical slicing menjadi dasar pembagian tanggung jawab fitur. `.github/CODEOWNERS` menjadi mekanisme reviewer berdasarkan path.
2. `.github/CODEOWNERS` mengikuti Sprint 4. Fallback `*` diletakkan paling atas karena GitHub memakai pattern terakhir yang cocok. Pattern yang lebih spesifik diletakkan di bawahnya.
3. Path P3: `src/lib/denda.ts`, `src/lib/tagihan.ts`, `src/lib/pembayaran.ts`, `src/lib/ai.ts`, `src/lib/ai-pemetaan.ts`, `src/lib/ai-mock.ts`, `src/features/denda/`, `src/app/(praktikan)/denda.tsx`, `src/app/(praktikan)/pembayaran.tsx`, `src/features/notifikasi/`, `src/lib/notifikasi.ts`, `server/`, serta design system.
4. `src/app/(asisten)/rekap.tsx` dan `src/app/(asisten)/rekap/**` tetap milik P2 Nashwa, bukan P3.
5. `src/features/izin/**` tetap milik P2 Nashwa. P3 hanya menyediakan modul AI dan kontrak hasil analisis.
6. File kontrak bersama yang perlu persetujuan PM: `src/types/firestore.ts`, `src/types/index.ts`, `src/lib/firebase.ts`, `firestore.rules`, `app.json`, `.env.example`.
7. Path yang belum dibuat tetap dicatat di CODEOWNERS. File implementasi kosong tidak dibuat.

## 2. Kontrak Data Firestore

Keputusan final:

1. Firebase Authentication tetap menjadi sumber identitas. Cloud Firestore tetap menjadi sumber data aplikasi.
2. Struktur `tagihan` mengikuti `docs/database/firestore-schema.md` bagian 4.8 tanpa field tambahan:

| Field | Tipe | Keterangan |
|---|---|---|
| `praktikanId` | String | UID Praktikan |
| `sesiId` | String | Referensi sesi |
| `kelasId` | String | Referensi kelas |
| `labId` | String | Identitas lokasi saat kejadian |
| `mataKuliahId` | String | Referensi mata kuliah |
| `nominal` | Number | Nominal denda |
| `status` | String | Status tagihan |
| `dibuatPada` | Timestamp | Waktu pembuatan |

3. Struktur `pembayaran` mengikuti `docs/database/firestore-schema.md` bagian 4.9 tanpa field tambahan:

| Field | Tipe | Keterangan |
|---|---|---|
| `tagihanId` | String | Referensi tagihan |
| `praktikanId` | String | UID Praktikan |
| `labId` | String | Lokasi terkait tagihan |
| `nominal` | Number | Nominal pembayaran |
| `orderId` | String | ID transaksi Midtrans |
| `status` | String | Status pembayaran |
| `dibuatPada` | Timestamp | Waktu transaksi |
| `dibayarPada` | Timestamp/Null | Waktu pembayaran |

4. Tipe TypeScript `TagihanFirestore` dan `PembayaranFirestore` sudah ditambahkan di `src/types/firestore.ts` sesuai schema di atas.
5. Status pembayaran memakai nilai final `pending`, `success`, dan `failed`. Status tagihan masih bertipe `string` karena schema belum menetapkan daftar nilai final.
6. Relasi tagihan ke presensi memakai pasangan `sesiId` dan `praktikanId`. Dokumen presensi memakai ID `praktikanId` di subcollection `sesi/{sesiId}/presensi`, sehingga pasangan tersebut unik. Field `presensiId` tidak ditambahkan karena tidak ada di schema.
7. Security Rules untuk `tagihan` dan `pembayaran` tetap default-deny. Akses client belum dibuka sampai alur backend dan webhook final.

## 3. Arsitektur Backend

Keputusan final:

1. Firebase Authentication dan Cloud Firestore tetap digunakan.
2. Vercel menjadi backend integrasi eksternal untuk Midtrans, AI bila credential harus disembunyikan, dan notifikasi.
3. Firebase Cloud Functions tidak digunakan.
4. Secret key, server key, credential AI rahasia, dan token sensitif hanya berada di environment Vercel. Nilai rahasia tidak ditulis di repository dan tidak dibundel ke aplikasi React Native.
5. Client hanya boleh membaca status akhir dari Firestore. Client tidak boleh menandai pembayaran berhasil atau mengubah status tagihan.

## 4. Midtrans

Keputusan final:

1. Midtrans hanya memakai Sandbox pada Sprint 4.
2. Integrasi Midtrans menjadi tanggung jawab P3 melalui backend Vercel.
3. Server Key Midtrans hanya berada di environment Vercel. Server Key tidak boleh berada di aplikasi, repository, atau variabel `EXPO_PUBLIC_*`.
4. Alur wajib: React Native meminta transaksi ke Vercel, Vercel membuat transaksi dengan Server Key, Midtrans Sandbox mengirim callback/webhook, Vercel memverifikasi keaslian transaksi, lalu Vercel memperbarui status transaksi dan tagihan di Firestore.
5. Status transaksi yang dikelola: `pending`, `success`, dan `failed`.
6. Status tagihan hanya berubah setelah verifikasi backend.
7. Pembayaran tidak mengubah status kehadiran Praktikan.

Hasil audit repository:

1. Tidak ada implementasi Midtrans, endpoint transaksi, atau webhook Midtrans di repository saat audit ini.
2. Tidak ada credential Midtrans yang dibaca, dicetak, atau diubah.
3. Tidak ada deploy Vercel atau perubahan data Firebase.
4. Security Rules `tagihan` dan `pembayaran` masih default-deny.

Masih menunggu konfirmasi:

1. Endpoint backend, skema request/response, dan mekanisme autentikasi.
2. Signature verification dan format payload callback Midtrans.
3. Mekanisme callback HTTPS untuk development.
4. Pemetaan status tagihan final terhadap status Midtrans.

## 5. AI

Keputusan final:

1. Auth API AI tersedia melalui environment variable. Nilai rahasia tidak dicatat di dokumen ini.
2. Implementasi yang sudah berjalan dipertahankan: `src/lib/ai.ts`, `src/lib/ai-pemetaan.ts`, dan `src/lib/ai-mock.ts`.
3. Endpoint dan payload yang sudah berjalan tidak diubah dan tidak dikarang ulang.
4. Mock `EXPO_PUBLIC_AI_MOCK=1` dipertahankan selama API belum siap atau saat pengujian tanpa kuota.
5. Kegagalan AI tidak boleh menghambat pengajuan izin. Pengajuan tetap tersimpan dengan status klasifikasi gagal atau menunggu.
6. Hasil AI hanya informasi pendukung Asprak, bukan keputusan otomatis.

Hasil audit:

1. Klien AI memakai `EXPO_PUBLIC_AI_BASE_URL`, `EXPO_PUBLIC_AI_API_KEY`, dan `EXPO_PUBLIC_AI_MODEL`.
2. Pemakaian `EXPO_PUBLIC_AI_API_KEY` di aplikasi adalah security gap karena nilai dapat diekstrak dari bundel.
3. Perpindahan pemanggilan AI ke Vercel belum dilakukan karena endpoint, payload, dan penempatan credential di environment Vercel belum dikonfirmasi.

## 6. Notifikasi

Keputusan final:

1. Implementasi Vercel yang sudah berjalan dipertahankan. Endpoint tidak dibangun ulang dan endpoint duplikat tidak dibuat.
2. Endpoint aktif: `POST /api/notifikasi` di `server/api/notifikasi.js`.
3. Server memverifikasi Firebase ID token, memeriksa hak pemanggil, mengambil token Expo dari `tokenPerangkat`, mengirim ke Expo Push API, dan mencatat event di `peristiwaNotifikasi` untuk idempotensi.
4. Token yang tidak valid dihapus dari `tokenPerangkat`.
5. Tipe event yang sudah didukung: `sesi-dibuka`, `jadwal-berubah`, `izin-diajukan`, `izin-disetujui`, dan `izin-ditolak`.

Hasil audit:

1. Implementasi notifikasi tidak diubah pada audit ini.
2. Tipe event untuk tagihan baru, pembayaran berhasil, dan pembayaran gagal belum ada di endpoint. Penambahan tipe tersebut menjadi pekerjaan lanjutan P3 dan harus memakai endpoint yang sama, bukan endpoint baru.
3. Klik notifikasi dan deep link ke halaman denda atau pembayaran masih menunggu halaman denda dan pembayaran dibuat.

## 7. Aturan Denda

Keputusan final PM:

1. Denda Rp10.000 per kejadian keterlambatan.
2. Grace period 15 menit.
3. Presensi sampai 15 menit setelah sesi dimulai dianggap tepat waktu.
4. Presensi lebih dari 15 menit setelah sesi dimulai dikenakan denda Rp10.000.
5. Maksimal satu tagihan per praktikan per sesi.
6. Tagihan terhubung dengan UID praktikan, sesi, dan presensi. Relasi presensi memakai `sesiId` dan `praktikanId`.
7. Izin yang disetujui bebas denda keterlambatan.
8. Alpha tidak otomatis dikenakan denda.
9. Pembayaran tidak mengubah status kehadiran.
10. Nominal dan grace period harus configurable, bukan hardcode di layar.
11. Perhitungan dan pembuatan tagihan dilakukan backend tepercaya dan idempotent.

Implementasi aturan murni:

1. `src/lib/denda.ts` menyediakan `KONFIGURASI_DENDA_BAWAAN`, `hitungDenda`, `dibebaskanDariDenda`, dan `kunciIdempotensiTagihan`.
2. Modul tersebut tidak menulis Firestore dan tidak membuat tagihan. Pembuatan tagihan tetap di backend.
3. Kunci idempotensi `denda_<sesiId>_<praktikanId>` menjamin satu tagihan per praktikan per sesi.
4. `hitungDenda` menerima konfigurasi nominal dan grace period, sehingga nilai tidak di-hardcode di pemanggil.

## 8. Dependency dan TBD

Sudah final:

| Item | Keputusan |
|---|---|
| Backend integrasi | Vercel, bukan Firebase Cloud Functions |
| Midtrans | Sandbox, Server Key hanya di environment Vercel |
| Denda | Rp10.000, grace period 15 menit, configurable |
| Notifikasi | Endpoint Vercel yang sudah berjalan dipertahankan |
| Firebase | Auth dan Firestore tetap menjadi sumber identitas dan data |

Masih menunggu:

| Item | Status | Pemilik |
|---|---|---|
| Endpoint dan skema request/response Midtrans | TBD | PM/Devano |
| Signature verification callback Midtrans | TBD | PM/Devano |
| Callback HTTPS untuk development | TBD | PM/Devano |
| Pemetaan status tagihan final | TBD | PM/Devano |
| Perpindahan AI ke Vercel bila credential harus disembunyikan | TBD | PM/Devano |
| Tipe notifikasi tagihan dan pembayaran di endpoint yang sama | TBD | P3 |
| Halaman denda dan pembayaran | TBD | P3 |
| Dukungan Web untuk Midtrans, notifikasi, dan AI | TBD | PM/Devano |

## 9. Validasi

Perintah yang dijalankan:

```bash
npx tsc --noEmit
npx expo lint
```

Hasil dicatat pada laporan akhir audit. Tidak ada commit, push, merge, deploy, seed, perubahan credential, atau penambahan dependency pada pekerjaan ini.
