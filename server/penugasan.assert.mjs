// Pemeriksaan otomatis resolusi Asprak aktif & operator kelas Sprint 4.
//
// Jalankan: node server/penugasan.assert.mjs

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  bolehSebagaiAsprak,
  bolehSebagaiOperatorJadwal,
  susunDaftarAsprak,
} = require('./lib/penugasan.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- susunDaftarAsprak ---
let daftar = susunDaftarAsprak({
  penugasanIds: ['asprak-1', 'asprak-2'],
  sesi: { asistenId: 'aslab-1' },
  kelas: { aslabId: 'aslab-1' },
});
pastikan(
  daftar.length === 2 && daftar.includes('asprak-1') && daftar.includes('asprak-2'),
  'sesi buatan aslab hanya mengirim ke asprak penugasan',
);

daftar = susunDaftarAsprak({
  penugasanIds: ['asprak-1'],
  sesi: { asistenId: 'asprak-1' },
  kelas: { aslabId: 'aslab-1' },
});
pastikan(daftar.length === 1 && daftar[0] === 'asprak-1', 'duplikat asprak dihapus');

daftar = susunDaftarAsprak({
  penugasanIds: [],
  sesi: { asistenId: 'asprak-lama' },
  kelas: {},
});
pastikan(
  daftar.length === 1 && daftar[0] === 'asprak-lama',
  'fallback sesi.asistenId tetap jalan untuk data lama',
);

// --- bolehSebagaiAsprak ---
pastikan(
  bolehSebagaiAsprak({
    uid: 'asprak-2',
    penugasanIds: ['asprak-1', 'asprak-2'],
    sesi: { asistenId: 'asprak-1' },
  }),
  'asprak kedua dari penugasanAsprak diizinkan',
);
pastikan(
  !bolehSebagaiAsprak({
    uid: 'asprak-asing',
    penugasanIds: ['asprak-1', 'asprak-2'],
    sesi: { asistenId: 'asprak-1' },
  }),
  'asprak luar ditolak',
);

// --- bolehSebagaiOperatorJadwal ---
pastikan(
  bolehSebagaiOperatorJadwal({
    uid: 'aslab-1',
    penugasanIds: ['asprak-1'],
    sesi: { asistenId: 'asprak-1' },
    kelas: { aslabId: 'aslab-1' },
  }),
  'aslab pengelola kelas boleh memicu jadwal-berubah',
);
pastikan(
  !bolehSebagaiOperatorJadwal({
    uid: 'aslab-lain',
    penugasanIds: ['asprak-1'],
    sesi: { asistenId: 'asprak-1' },
    kelas: { aslabId: 'aslab-1' },
  }),
  'aslab kelas lain ditolak',
);

console.log(`OK ${jumlah} pemeriksaan penugasan server`);
