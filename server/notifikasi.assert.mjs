// Pemeriksaan otomatis pesan notifikasi tagihan dan pembayaran
// (DVN-14, DVN-15, DVN-16).
//
// Jalankan: node server/notifikasi.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Hanya penyusunan pesan dan kunci idempotensi.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  TIPE_NOTIFIKASI,
  butuhPraktikan,
  kunciNotifikasi,
  susunPesanNotifikasi,
} = require('./lib/notifikasi.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const konteks = {
  kelas: { nama: 'Struktur Data' },
  sesi: { hari: 'Senin', tanggal: '2026-11-30', jamMulai: '13:00', jamSelesai: '15:30' },
  tagihan: { nominal: 10000, tagihanId: 'denda_sesi-1_uid-1' },
};

// --- Tiga tipe baru harus dikenali ---
for (const tipe of ['tagihan-baru', 'pembayaran-berhasil', 'pembayaran-gagal']) {
  pastikan(TIPE_NOTIFIKASI.includes(tipe), `${tipe} harus terdaftar`);
}

// Tipe lama tetap ada, jangan sampai regresi.
for (const tipe of [
  'sesi-dibuka',
  'jadwal-berubah',
  'izin-diajukan',
  'izin-disetujui',
  'izin-ditolak',
]) {
  pastikan(TIPE_NOTIFIKASI.includes(tipe), `${tipe} tidak boleh hilang`);
}

// --- Hanya tipe izin yang butuh praktikanId; tipe tagihan ikut tagihanId ---
pastikan(butuhPraktikan('izin-disetujui') === true, 'izin-disetujui butuh praktikan');
pastikan(butuhPraktikan('izin-ditolak') === true, 'izin-ditolak butuh praktikan');
pastikan(butuhPraktikan('tagihan-baru') === false, 'tagihan-baru tidak butuh praktikan');
pastikan(butuhPraktikan('pembayaran-berhasil') === false, 'berhasil tidak butuh praktikan');
pastikan(butuhPraktikan('sesi-dibuka') === false, 'sesi-dibuka tidak butuh praktikan');

// --- Pesan tagihan baru memuat nominal dan nama kelas (DVN-14) ---
let pesan = susunPesanNotifikasi('tagihan-baru', konteks);
pastikan(/10\.000/.test(pesan.body), 'nominal tampil sebagai rupiah');
pastikan(pesan.body.includes('Struktur Data'), 'nama kelas tampil');
pastikan(pesan.title.length > 0, 'judul tidak kosong');

// --- Pesan pembayaran berhasil (DVN-15) ---
pesan = susunPesanNotifikasi('pembayaran-berhasil', konteks);
pastikan(pesan.title.toLowerCase().includes('berhasil'), 'judul menyebut berhasil');
pastikan(/10\.000/.test(pesan.body), 'nominal tampil');

// --- Pesan pembayaran gagal (DVN-16) tidak boleh menyamar jadi lunas ---
pesan = susunPesanNotifikasi('pembayaran-gagal', konteks);
pastikan(pesan.title.toLowerCase().includes('gagal'), 'judul menyebut gagal');
pastikan(!/lunas|berhasil|sudah dibayar/i.test(pesan.body), 'tidak boleh menyiratkan lunas');
pastikan(pesan.body.includes('Struktur Data'), 'nama kelas tampil');

// Nominal tidak valid tidak menghasilkan "RpNaN".
pesan = susunPesanNotifikasi('tagihan-baru', {
  ...konteks,
  tagihan: { nominal: Number.NaN, tagihanId: 'x' },
});
pastikan(!/NaN/.test(pesan.body), 'nominal tidak valid tidak jadi NaN');

// --- Kunci idempotensi: satu notifikasi per kejadian (DVN-14) ---
pastikan(
  kunciNotifikasi('tagihan-baru', 'denda_sesi-1_uid-1') ===
    kunciNotifikasi('tagihan-baru', 'denda_sesi-1_uid-1'),
  'kunci sama untuk kejadian sama',
);
pastikan(
  kunciNotifikasi('tagihan-baru', 'denda_sesi-1_uid-1') !==
    kunciNotifikasi('tagihan-baru', 'denda_sesi-2_uid-1'),
  'tagihan beda, kunci beda',
);
pastikan(
  kunciNotifikasi('tagihan-baru', 'x') !== kunciNotifikasi('pembayaran-berhasil', 'x'),
  'tipe beda, kunci beda',
);

console.log(`OK ${jumlah} pemeriksaan notifikasi`);
