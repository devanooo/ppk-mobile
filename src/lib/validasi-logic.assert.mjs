// Pemeriksaan otomatis modul validasi bersama.
//
// Jalankan: node src/lib/validasi-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PANJANG_NIM,
  PESAN_VALIDASI,
  buatNamaKelasMatkul,
  ekstrakKodeKelas,
  validasiJamSesi,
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

// Jam buka sesi harus format HH:mm dan minimal < maksimal.
pastikan(validasiJamSesi('07:00', '21:00').ok, 'jam sesi valid harus diterima');
pastikan(!validasiJamSesi('7:00', '21:00').ok, 'jam tanpa 2 digit harus ditolak');
pastikan(!validasiJamSesi('25:00', '21:00').ok, 'jam > 23 harus ditolak');
pastikan(!validasiJamSesi('21:00', '07:00').ok, 'jam minimal >= maksimal harus ditolak');
pastikan(!validasiJamSesi('12:00', '12:00').ok, 'jam minimal == maksimal harus ditolak');

// Format nama kelas per mata kuliah tanpa duplikasi kata "Kelas".
pastikan(
  buatNamaKelasMatkul('Pemrograman Web', 'A') === 'Pemrograman Web - Kelas A',
  'kode singkat harus membentuk "{Matkul} - Kelas {Kode}"',
);
pastikan(
  buatNamaKelasMatkul('Pemrograman Web', 'Kelas B') === 'Pemrograman Web - Kelas B',
  'input yang sudah diawali "Kelas " tidak boleh menduplikasi kata Kelas',
);
pastikan(
  buatNamaKelasMatkul('', 'A') === '',
  'nama matkul kosong harus menghasilkan string kosong',
);
pastikan(
  ekstrakKodeKelas('Pemrograman Web - Kelas A', 'Pemrograman Web') === 'Kelas A',
  'ekstrakKodeKelas harus mengembalikan bagian kelas',
);

console.log(`OK ${jumlah} pemeriksaan validasi`);
