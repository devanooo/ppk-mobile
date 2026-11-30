// Pemeriksaan tambahan: kunci idempotensi per penerima.
//
// Jalankan: node server/notifikasi.assert.mjs
//
// Digabung di satu berkas supaya satu perintah memeriksa seluruh modul.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { kunciNotifikasi } = require('./lib/notifikasi.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Satu kelas bisa punya banyak peserta. Kunci tanpa penerima membuat notifikasi
// hanya terkirim ke peserta pertama, sisanya dianggap duplikat.
const a = kunciNotifikasi('tagihan-baru', 'denda_s1', 'uid-1');
const b = kunciNotifikasi('tagihan-baru', 'denda_s1', 'uid-2');
pastikan(a !== b, 'penerima beda harus jadi kunci beda');

// Kejadian yang sama untuk penerima yang sama = duplikat, harus sama.
pastikan(
  kunciNotifikasi('tagihan-baru', 'denda_s1', 'uid-1') === a,
  'penerima sama harus jadi kunci sama',
);

// Tanpa penerima tetap menghasilkan kunci, tidak crash.
pastikan(
  typeof kunciNotifikasi('sesi-dibuka', 's1') === 'string',
  'penerima opsional tetap menghasilkan kunci',
);

console.log(`OK ${jumlah} pemeriksaan kunci notifikasi`);
