// Pemeriksaan otomatis tampilan tagihan (DVN-05, DVN-11).
//
// Jalankan: node src/lib/tagihan-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PESAN_TAGIHAN,
  alasanTagihan,
  formatRupiah,
  tanggalTagihan,
} from './tagihan.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Nominal denda dari keputusan PM.
pastikan(formatRupiah(10000) === 'Rp10.000', 'sepuluh ribu');
pastikan(formatRupiah(0) === 'Rp0', 'nol');
pastikan(formatRupiah(500) === 'Rp500', 'di bawah seribu tanpa pemisah');
pastikan(formatRupiah(1000) === 'Rp1.000', 'seribu');
pastikan(formatRupiah(1000000) === 'Rp1.000.000', 'sejuta');
pastikan(formatRupiah(1234567) === 'Rp1.234.567', 'tujuh digit');

// Desimal dibulatkan, karena rupiah tidak memakai sen di modul ini.
pastikan(formatRupiah(10000.4) === 'Rp10.000', 'desimal ke bawah');
pastikan(formatRupiah(10000.6) === 'Rp10.001', 'desimal ke atas');

// Nilai tidak wajar tidak menghasilkan "RpNaN".
pastikan(formatRupiah(Number.NaN) === PESAN_TAGIHAN.nominalTidakValid, 'NaN ditolak');
pastikan(
  formatRupiah(Number.POSITIVE_INFINITY) === PESAN_TAGIHAN.nominalTidakValid,
  'Infinity ditolak',
);

// Nominal negatif dipertahankan tandanya, tidak disembunyikan.
pastikan(formatRupiah(-5000) === '-Rp5.000', 'nominal negatif ditandai');

// Alasan diturunkan dari nominal karena schema tidak punya field alasan.
pastikan(
  alasanTagihan({ nominal: 10000 }) === PESAN_TAGIHAN.alasanTerlambat,
  'nominal positif memakai alasan keterlambatan',
);
pastikan(
  alasanTagihan({ nominal: 0 }) === PESAN_TAGIHAN.alasanTidakDiketahui,
  'nominal nol memakai alasan umum',
);

// Timestamp Firestore dibaca sebagai Date.
const tiruanTimestamp = { toDate: () => new Date('2026-11-30T06:00:00Z') };
pastikan(
  tanggalTagihan({ dibuatPada: tiruanTimestamp })?.toISOString() ===
    '2026-11-30T06:00:00.000Z',
  'timestamp Firestore terbaca',
);
pastikan(
  tanggalTagihan({ dibuatPada: null })?.getTime() === 0,
  'timestamp kosong menjadi epoch',
);

console.log(`OK ${jumlah} pemeriksaan tagihan`);
