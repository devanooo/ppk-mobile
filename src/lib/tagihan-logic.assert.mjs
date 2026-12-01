// Pemeriksaan otomatis tampilan tagihan (DVN-05, DVN-11).
//
// Jalankan: node src/lib/tagihan-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PESAN_TAGIHAN,
  alasanTagihan,
  formatRupiah,
  labelStatusTagihan,
  tanggalTagihan,
  tanggalTagihanSingkat,
  urutkanTagihan,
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

// Alasan memakai field tersimpan bila ada, dan jatuh ke nominal bila kosong.
pastikan(
  alasanTagihan({ nominal: 10000, alasan: 'Terlambat lebih dari 15 menit' }) ===
    'Terlambat lebih dari 15 menit',
  'alasan tersimpan dipakai lebih dulu',
);
pastikan(
  alasanTagihan({ nominal: 10000 }) === PESAN_TAGIHAN.alasanTerlambat,
  'nominal positif memakai alasan keterlambatan',
);
pastikan(
  alasanTagihan({ nominal: 0 }) === PESAN_TAGIHAN.alasanTidakDiketahui,
  'nominal nol memakai alasan umum',
);

// Label status (NFR-S4-09).
pastikan(labelStatusTagihan('belum-dibayar') === 'Belum dibayar', 'label belum dibayar');
pastikan(labelStatusTagihan('pending') === 'Menunggu pembayaran', 'label pending');
pastikan(labelStatusTagihan('dibayar') === 'Lunas', 'label lunas');
pastikan(labelStatusTagihan('gagal') === 'Pembayaran gagal', 'label gagal');
pastikan(labelStatusTagihan('asing') === 'Status: asing', 'status asing tetap berlabel');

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
pastikan(
  tanggalTagihanSingkat({ dibuatPada: tiruanTimestamp }) === '30/11/2026',
  'format singkat d/m/yyyy',
);
pastikan(tanggalTagihanSingkat({ dibuatPada: null }) === '—', 'tanggal kosong jadi strip');

// Pengurutan terbaru lebih dulu tanpa composite index Firestore.
const lama = { id: 'a', dibuatPada: { toDate: () => new Date('2026-11-29T06:00:00Z') } };
const baru = { id: 'b', dibuatPada: { toDate: () => new Date('2026-11-30T06:00:00Z') } };
const terurut = urutkanTagihan([lama, baru]);
pastikan(terurut[0].id === 'b' && terurut[1].id === 'a', 'tagihan terbaru di atas');

console.log(`OK ${jumlah} pemeriksaan tagihan`);
