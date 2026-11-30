// Pemeriksaan otomatis penanganan notifikasi tagihan (DVN-14, DVN-15, DVN-16).
//
// Jalankan: node server/notif-tagihan.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Menguji keputusan "event siapa, ke siapa,
// dengan kunci apa", bukan pengiriman Expo.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { rencanaNotifikasiTagihan } = require('./lib/notifikasi-tagihan.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const tagihan = {
  id: 'denda_sesi-1_uid-1',
  praktikanId: 'uid-1',
  sesiId: 'sesi-1',
  nominal: 10000,
};

const kelas = { nama: 'Struktur Data' };
const sesi = { hari: 'Senin', tanggal: '2026-11-30', jamMulai: '13:00' };

// --- DVN-14: tagihan baru dikirim ke praktikan pemilik tagihan ---
let rencana = rencanaNotifikasiTagihan({
  tipe: 'tagihan-baru',
  tagihan,
  kelas,
  sesi,
});
pastikan(rencana.ok, 'tagihan-baru harus bisa direncanakan');
pastikan(rencana.penerima.length === 1, 'satu penerima');
pastikan(rencana.penerima[0] === 'uid-1', 'penerima adalah praktikan pemilik tagihan');
pastikan(rencana.pesan.title.length > 0, 'judul ada');
pastikan(/10\.000/.test(rencana.pesan.body), 'nominal tampil');

// --- DVN-15: pembayaran berhasil, penerima praktikan ---
rencana = rencanaNotifikasiTagihan({
  tipe: 'pembayaran-berhasil',
  tagihan,
  kelas,
  sesi,
});
pastikan(rencana.ok && rencana.penerima[0] === 'uid-1', 'berhasil ke praktikan');
pastikan(rencana.pesan.title.toLowerCase().includes('berhasil'), 'judul berhasil');

// --- DVN-16: pembayaran gagal tidak menyiratkan lunas ---
rencana = rencanaNotifikasiTagihan({
  tipe: 'pembayaran-gagal',
  tagihan,
  kelas,
  sesi,
});
pastikan(rencana.ok && rencana.penerima[0] === 'uid-1', 'gagal ke praktikan');
pastikan(rencana.pesan.title.toLowerCase().includes('gagal'), 'judul gagal');

// --- Kunci idempotensi memuat penerima (satu kelas banyak peserta) ---
const kunciA = rencana.kunci;
const kunciB = rencanaNotifikasiTagihan({
  tipe: 'pembayaran-gagal',
  tagihan: { ...tagihan, praktikanId: 'uid-2' },
  kelas,
  sesi,
}).kunci;
pastikan(kunciA !== kunciB, 'penerima beda harus jadi kunci beda');

// Kunci sama untuk kejadian yang sama = pengiriman berulang dilewati.
pastikan(
  kunciA ===
    rencanaNotifikasiTagihan({
      tipe: 'pembayaran-gagal',
      tagihan,
      kelas,
      sesi,
    }).kunci,
  'kejadian sama harus jadi kunci sama',
);

// --- Penolakan yang wajar ---
pastikan(
  !rencanaNotifikasiTagihan({ tipe: 'tagihan-baru', tagihan: {}, kelas, sesi }).ok,
  'tagihan tanpa praktikanId ditolak',
);
pastikan(
  !rencanaNotifikasiTagihan({
    tipe: 'tagihan-baru',
    tagihan: { ...tagihan, praktikanId: '' },
    kelas,
    sesi,
  }).ok,
  'praktikanId kosong ditolak',
);
pastikan(
  !rencanaNotifikasiTagihan({ tipe: 'sesi-dibuka', tagihan, kelas, sesi }).ok,
  'tipe bukan tagihan/pembayaran ditolak modul ini',
);

console.log(`OK ${jumlah} pemeriksaan notifikasi tagihan`);
