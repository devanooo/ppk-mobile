// Pemeriksaan otomatis modul validasi bersama.
//
// Jalankan: node src/lib/validasi-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PANJANG_NIM,
  PESAN_VALIDASI,
  validasiNim,
} from './validasi.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// NIM harus tepat 14 digit angka.
pastikan(PANJANG_NIM === 14, 'panjang NIM harus 14');
pastikan(validasiNim('24060101234567').ok, 'NIM 14 digit harus diterima');
pastikan(!validasiNim('2406010123456').ok, 'NIM 13 digit harus ditolak');
pastikan(!validasiNim('240601012345').ok, 'NIM 12 digit harus ditolak');
pastikan(!validasiNim('240601012345678').ok, 'NIM 15 digit harus ditolak');
pastikan(!validasiNim('2406010123456A').ok, 'NIM dengan huruf harus ditolak');
pastikan(!validasiNim('24060101-234567').ok, 'NIM dengan simbol harus ditolak');
pastikan(
  validasiNim('2406').pesan === PESAN_VALIDASI.nimPraktikan,
  'pesan validasi harus sesuai',
);

console.log(`OK ${jumlah} pemeriksaan validasi`);
