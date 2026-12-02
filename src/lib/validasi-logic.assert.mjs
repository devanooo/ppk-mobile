// Pemeriksaan otomatis modul validasi bersama.
//
// Jalankan: node src/lib/validasi-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PANJANG_NIM,
  PESAN_VALIDASI,
  apakahDalamRentangWaktu,
  buatNamaKelasMatkul,
  ekstrakKodeKelas,
  formatLabelRentangPatokan,
  geserTanggalPatokan,
  hitungPraktikanUnik,
  keTanggalWaktuJakarta,
  lewatiHeaderCsv,
  parseCsv,
  parseCsvBulkKelas,
  validasiJamOperasionalBukaSesi,
  validasiJamSesi,
  validasiNim,
  validasiRentangJamOperasionalSesi,
  waktuJakarta,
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

// Parser CSV & validasi bulk kelas.
const hasilCsvKoma = parseCsv('mata_kuliah,nama_kelas,kode_lab\n"Pemrograman, Web",Kelas C,LAB_AP');
pastikan(hasilCsvKoma.length === 2, 'parseCsv harus membaca 2 baris');
pastikan(
  hasilCsvKoma[1][0] === 'Pemrograman, Web',
  'parseCsv harus mempertahankan koma di dalam tanda kutip',
);

const hasilCsvTitikKoma = lewatiHeaderCsv(
  parseCsv('mata_kuliah;nama_kelas;kode_lab\nPemrograman Web;D;LAB_B'),
  ['mata_kuliah'],
);
pastikan(hasilCsvTitikKoma.length === 1, 'lewatiHeaderCsv harus melewati baris header');

const hasilBulk = parseCsvBulkKelas(
  [
    'mata_kuliah,nama_kelas,kode_lab',
    'Pemrograman Web,Kelas C,LAB_AP',
    'Pemrograman Web,,LAB_AP',
    'Pemrograman Web,Kelas A,LAB_AP',
  ].join('\n'),
  [{ id: 'mk1', kode: 'PW01', nama: 'Pemrograman Web' }],
  [{ id: 'lab_ap', code: 'LAB_AP', name: 'Lab AP' }],
  [{ id: 'k1', nama: 'Pemrograman Web - Kelas A' }],
);
pastikan(hasilBulk.length === 3, 'parseCsvBulkKelas harus memproses 3 baris data');
pastikan(hasilBulk[0].status === 'diterima', 'baris valid harus berstatus diterima');
pastikan(hasilBulk[1].status === 'ditolak', 'baris kelas kosong harus ditolak');
pastikan(hasilBulk[2].status === 'ditolak', 'baris duplikat kelas harus ditolak');

// Filter waktu (Hari Ini / Minggu Ini / Bulan Ini) untuk Dashboard & Monitoring Aslab.
const patokanRabu = new Date(2026, 11, 2, 10, 0, 0); // Rabu, 2 Des 2026
pastikan(
  apakahDalamRentangWaktu('2026-12-02', 'hari', patokanRabu),
  'tanggal sama masuk rentang hari',
);
pastikan(
  !apakahDalamRentangWaktu('2026-12-03', 'hari', patokanRabu),
  'tanggal berbeda tidak masuk rentang hari',
);
pastikan(
  apakahDalamRentangWaktu('2026-12-02', 'minggu', patokanRabu),
  'hari awal (Rabu) masuk rentang 7 hari',
);
pastikan(
  apakahDalamRentangWaktu('2026-12-08', 'minggu', patokanRabu),
  'hari ketujuh (Selasa) masuk rentang 7 hari',
);
pastikan(
  !apakahDalamRentangWaktu('2026-12-01', 'minggu', patokanRabu),
  'hari sebelum tanggal patokan tidak masuk rentang 7 hari',
);
pastikan(
  !apakahDalamRentangWaktu('2026-12-09', 'minggu', patokanRabu),
  'hari kedelapan (Rabu berikutnya) tidak masuk rentang 7 hari',
);
pastikan(
  apakahDalamRentangWaktu('2026-12-31', 'bulan', patokanRabu),
  'akhir bulan yang sama masuk rentang bulan',
);
pastikan(
  !apakahDalamRentangWaktu('2026-11-30', 'bulan', patokanRabu),
  'bulan sebelumnya tidak masuk rentang bulan',
);
pastikan(
  !apakahDalamRentangWaktu('2026-02-30', 'bulan', patokanRabu),
  'tanggal kalender tidak valid harus ditolak',
);

// Hitung praktikan unik lintas kelas.
pastikan(
  hitungPraktikanUnik([
    { pesertaIds: ['u1', 'u2'] },
    { pesertaIds: ['u2', 'u3', ''] },
  ]) === 3,
  'praktikan yang sama di dua kelas hanya dihitung sekali',
);

// Geser & format tanggal patokan.
const geserBulan = geserTanggalPatokan(new Date(2026, 0, 31), 'bulan', 1);
pastikan(
  geserBulan.getFullYear() === 2026 &&
    geserBulan.getMonth() === 1 &&
    geserBulan.getDate() === 28,
  'geser bulan dari 31 Jan harus clamp ke 28 Feb',
);
pastikan(
  formatLabelRentangPatokan(patokanRabu, 'hari') === 'Rab, 2 Des 2026',
  'format label harian harus sesuai',
);
pastikan(
  formatLabelRentangPatokan(patokanRabu, 'minggu') === '2 - 8 Des 2026',
  'format label mingguan 7 hari (Rabu-Selasa) harus sesuai',
);
pastikan(
  formatLabelRentangPatokan(patokanRabu, 'bulan') === 'Desember 2026',
  'format label bulanan harus sesuai',
);

// Validasi jam operasional sesi 07.00-21.00 WIB (Asia/Jakarta).
pastikan(
  !validasiJamOperasionalBukaSesi(new Date('2026-12-02T06:59:00+07:00')).ok,
  '06.59 WIB tidak boleh membuka sesi',
);
pastikan(
  validasiJamOperasionalBukaSesi(new Date('2026-12-02T07:00:00+07:00')).ok,
  '07.00 WIB boleh membuka sesi',
);
pastikan(
  validasiJamOperasionalBukaSesi(new Date('2026-12-02T12:00:00+07:00')).ok,
  '12.00 WIB boleh membuka sesi',
);
pastikan(
  validasiJamOperasionalBukaSesi(new Date('2026-12-02T20:59:00+07:00')).ok,
  '20.59 WIB boleh membuka sesi',
);
pastikan(
  validasiJamOperasionalBukaSesi(new Date('2026-12-02T21:00:00+07:00')).ok,
  '21.00 WIB boleh membuka sesi',
);
pastikan(
  !validasiJamOperasionalBukaSesi(new Date('2026-12-02T21:01:00+07:00')).ok,
  '21.01 WIB tidak boleh membuka sesi',
);

// Validasi rentang jadwal sesi Aslab (07.00-21.00 WIB).
pastikan(
  !validasiRentangJamOperasionalSesi('06:59', '09:00').ok,
  'jam mulai 06:59 harus ditolak',
);
pastikan(
  validasiRentangJamOperasionalSesi('07:00', '09:00').ok,
  'jam mulai 07:00 harus diterima',
);
pastikan(
  validasiRentangJamOperasionalSesi('19:00', '21:00').ok,
  'jam selesai 21:00 harus diterima',
);
pastikan(
  !validasiRentangJamOperasionalSesi('19:00', '21:01').ok,
  'jam selesai 21:01 harus ditolak',
);
pastikan(
  !validasiRentangJamOperasionalSesi('21:01', '22:00').ok,
  'jam mulai 21:01 harus ditolak',
);

// Konversi tanggal & jam Asia/Jakarta tetap konsisten terlepas dari TZ perangkat.
const tglJakarta = keTanggalWaktuJakarta('2026-12-02', '07:00');
pastikan(
  tglJakarta !== null &&
    tglJakarta.getTime() === new Date('2026-12-02T07:00:00+07:00').getTime(),
  'keTanggalWaktuJakarta harus menghasilkan instant +07:00',
);
pastikan(
  keTanggalWaktuJakarta('2026-02-30', '07:00') === null,
  'tanggal tidak nyata harus menghasilkan null',
);
pastikan(
  waktuJakarta(new Date('2026-12-02T00:00:00Z')).teksJam === '07.00',
  '00:00 UTC harus terbaca 07.00 WIB',
);

console.log(`OK ${jumlah} pemeriksaan validasi`);
