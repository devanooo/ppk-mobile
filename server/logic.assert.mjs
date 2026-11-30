// Pemeriksaan otomatis logika server.
//
// Jalankan: node server/logic.assert.mjs
//
// Tanpa Firebase, tanpa jaringan, tanpa credential. Hanya fungsi murni.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { hitungDenda, kunciIdempotensiTagihan } = require('./lib/denda.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const mulai = new Date('2026-11-30T06:00:00Z');
const menit = (n) => new Date(mulai.getTime() + n * 60_000);

// Cermin dari `src/lib/denda.ts`: hasilnya harus sama untuk input yang sama.
pastikan(hitungDenda(menit(-5), mulai).terlambat === false, 'lebih awal aman');
pastikan(hitungDenda(menit(-5), mulai).menitTerlambat === 0, 'tidak negatif');
pastikan(hitungDenda(menit(-5), mulai).nominalDenda === 0, 'lebih awal tanpa denda');
pastikan(hitungDenda(menit(15), mulai).terlambat === false, 'tepat 15 masih toleransi');
pastikan(hitungDenda(menit(15), mulai).nominalDenda === 0, 'tepat 15 tanpa denda');
pastikan(hitungDenda(menit(16), mulai).terlambat === true, 'lewat 15 terlambat');
pastikan(hitungDenda(menit(16), mulai).nominalDenda === 10000, 'nominal Rp10.000');
pastikan(hitungDenda(menit(200), mulai).nominalDenda === 10000, 'denda per kejadian');
pastikan(hitungDenda(menit(16), mulai).menitTerlambat === 16, 'menit terlambat dicatat');

// Konfigurasi bisa ditimpa supaya nilai tidak terkunci di satu tempat.
pastikan(
  hitungDenda(menit(6), mulai, { gracePeriodMenit: 5 }).terlambat === true,
  'grace 5 menit menolak menit ke-6',
);
pastikan(
  hitungDenda(menit(6), mulai, { nominal: 25000, gracePeriodMenit: 5 })
    .nominalDenda === 25000,
  'nominal bisa ditimpa',
);

// Idempotensi: satu tagihan per pasangan praktikan-sesi.
pastikan(kunciIdempotensiTagihan('u1', 's1') === 'denda_s1_u1', 'format kunci');
pastikan(
  kunciIdempotensiTagihan('u1', 's1') === kunciIdempotensiTagihan('u1', 's1'),
  'kunci stabil untuk kejadian yang sama',
);
pastikan(
  kunciIdempotensiTagihan('u1', 's1') !== kunciIdempotensiTagihan('u2', 's1'),
  'praktikan beda menghasilkan kunci beda',
);
pastikan(
  kunciIdempotensiTagihan('u1', 's1') !== kunciIdempotensiTagihan('u1', 's2'),
  'sesi beda menghasilkan kunci beda',
);

console.log(`OK ${jumlah} pemeriksaan server`);
