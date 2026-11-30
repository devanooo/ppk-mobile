// Pemeriksaan otomatis: pembayaran tidak menyentuh status kehadiran (DVN-17).
//
// Jalankan: node server/kehadiran.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Menguji aturan pemetaan status yang dipakai
// `api/midtrans-webhook.js`, bukan endpoint HTTP-nya.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { aksiUntukTagihan, petakanStatus } = require('./lib/midtrans.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- DVN-17: webhook hanya boleh menyentuh status tagihan ---
// Fungsi ini mengembalikan field yang boleh berubah. Status kehadiran ada di
// subcollection `presensi`, yang tidak pernah disebut, jadi tidak tersentuh.

let aksi = aksiUntukTagihan({ statusTagihan: 'belum-dibayar', statusBayar: 'success' });
pastikan(aksi.ubahTagihan === true, 'success mengubah tagihan');
pastikan(aksi.statusBaru === 'dibayar', 'success menandai tagihan dibayar');
pastikan(
  aksi.fieldTerlarang === undefined,
  'tidak ada field kehadiran yang disentuh',
);

aksi = aksiUntukTagihan({ statusTagihan: 'belum-dibayar', statusBayar: 'failed' });
pastikan(aksi.ubahTagihan === true && aksi.statusBaru === 'gagal', 'failed menandai gagal');

aksi = aksiUntukTagihan({ statusTagihan: 'belum-dibayar', statusBayar: 'pending' });
pastikan(aksi.ubahTagihan === false, 'pending tidak mengubah tagihan');

// Tagihan yang sudah dibayar tidak pernah mundur.
aksi = aksiUntukTagihan({ statusTagihan: 'dibayar', statusBayar: 'failed' });
pastikan(aksi.ubahTagihan === false, 'tagihan lunas tidak mundur jadi gagal');
aksi = aksiUntukTagihan({ statusTagihan: 'dibayar', statusBayar: 'success' });
pastikan(aksi.ubahTagihan === false, 'tagihan lunas tidak ditulis ulang');

// Tagihan yang sudah gagal boleh jadi lunas (percobaan ulang berhasil).
aksi = aksiUntukTagihan({ statusTagihan: 'gagal', statusBayar: 'success' });
pastikan(aksi.ubahTagihan === true && aksi.statusBaru === 'dibayar', 'gagal bisa jadi lunas');

// Status yang tidak dikenal tidak mengubah apa pun.
aksi = aksiUntukTagihan({ statusTagihan: 'belum-dibayar', statusBayar: 'aneh' });
pastikan(aksi.ubahTagihan === false, 'status tak dikenal tidak mengubah tagihan');

// Pemetaan Midtrans tetap benar untuk ketiga status kontrak.
pastikan(petakanStatus({ transaction_status: 'settlement' }) === 'success', 'settlement');
pastikan(petakanStatus({ transaction_status: 'pending' }) === 'pending', 'pending');
pastikan(petakanStatus({ transaction_status: 'deny' }) === 'failed', 'deny');

console.log(`OK ${jumlah} pemeriksaan kehadiran`);
