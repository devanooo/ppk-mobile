// Pemeriksaan otomatis modul validasi bersama.
//
// Jalankan: node src/lib/validasi-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PANJANG_NIM,
  PESAN_VALIDASI,
  buatNamaKelasMatkul,
  parseCsv,
  validasiBatasKeterlambatan,
  validasiJamSesi,
  validasiKoordinat,
  validasiNim,
  validasiRadius,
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

// Validasi ruang laboratorium fisik.
pastikan(validasiKoordinat(-7.05, 110.44).ok, 'koordinat valid harus diterima');
pastikan(!validasiKoordinat(-95, 110.44).ok, 'latitude di luar rentang harus ditolak');
pastikan(validasiRadius(35).ok, 'radius positif harus diterima');
pastikan(!validasiRadius(0).ok, 'radius 0 harus ditolak');
pastikan(validasiBatasKeterlambatan(15).ok, 'grace period 15 menit harus diterima');
pastikan(!validasiBatasKeterlambatan(-1).ok, 'grace period negatif harus ditolak');
pastikan(validasiJamSesi('07:00', '18:00').ok, 'rentang jam sesi valid harus diterima');
pastikan(!validasiJamSesi('18:00', '07:00').ok, 'jam mulai >= jam selesai harus ditolak');

// Penamaan kelas gabungan.
pastikan(
  buatNamaKelasMatkul('Dasar Pemrograman', 'A') === 'Dasar Pemrograman - Kelas A',
  'kode kelas singkat harus diformat menjadi Kelas A',
);
pastikan(
  buatNamaKelasMatkul('Dasar Pemrograman', 'Kelas B') === 'Dasar Pemrograman - Kelas B',
  'label Kelas B tidak boleh digandakan',
);

// Parser CSV.
const hasilCsv = parseCsv('mata_kuliah,nama_kelas,kode_lab\nDasar Pemrograman,A,LAB_AP\n');
pastikan(hasilCsv.length === 2, 'parser CSV harus membaca header dan 1 baris');
pastikan(hasilCsv[1][2] === 'LAB_AP', 'kolom kode_lab harus terbaca tepat');

console.log(`OK ${jumlah} pemeriksaan validasi`);
