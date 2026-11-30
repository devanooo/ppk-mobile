// Pemeriksaan otomatis kontrak event notifikasi klien (DVN-14, DVN-15, DVN-16).
//
// Jalankan: node src/lib/notifikasi-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  TIPE_EVENT_NOTIFIKASI,
  butuhTagihan,
  sahkanEvent,
} from './notifikasi-aturan.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Tiga tipe baru harus ada, tipe lama tidak boleh hilang.
for (const tipe of [
  'tagihan-baru',
  'pembayaran-berhasil',
  'pembayaran-gagal',
]) {
  pastikan(TIPE_EVENT_NOTIFIKASI.includes(tipe), `${tipe} harus terdaftar`);
}

for (const tipe of [
  'sesi-dibuka',
  'jadwal-berubah',
  'izin-diajukan',
  'izin-disetujui',
  'izin-ditolak',
]) {
  pastikan(TIPE_EVENT_NOTIFIKASI.includes(tipe), `${tipe} tidak boleh hilang`);
}

// Tipe tagihan memakai tagihanId, bukan sesiId.
pastikan(butuhTagihan('tagihan-baru') === true, 'tagihan-baru butuh tagihanId');
pastikan(butuhTagihan('pembayaran-berhasil') === true, 'berhasil butuh tagihanId');
pastikan(butuhTagihan('pembayaran-gagal') === true, 'gagal butuh tagihanId');
pastikan(butuhTagihan('sesi-dibuka') === false, 'sesi-dibuka tidak butuh tagihanId');
pastikan(butuhTagihan('izin-diajukan') === false, 'izin tidak butuh tagihanId');

// Event tagihan tanpa tagihanId ditolak sebelum dikirim.
let hasil = sahkanEvent({ tipe: 'tagihan-baru' });
pastikan(!hasil.ok, 'tagihan-baru tanpa tagihanId harus ditolak');

hasil = sahkanEvent({ tipe: 'tagihan-baru', tagihanId: 'denda_s1_u1' });
pastikan(hasil.ok, 'tagihan-baru dengan tagihanId diterima');

// Event sesi tetap butuh sesiId.
hasil = sahkanEvent({ tipe: 'sesi-dibuka' });
pastikan(!hasil.ok, 'sesi-dibuka tanpa sesiId ditolak');
hasil = sahkanEvent({ tipe: 'sesi-dibuka', sesiId: 's1' });
pastikan(hasil.ok, 'sesi-dibuka dengan sesiId diterima');

// Tipe yang tidak dikenal ditolak.
pastikan(!sahkanEvent({ tipe: 'apa-saja', sesiId: 's1' }).ok, 'tipe asing ditolak');
pastikan(!sahkanEvent({}).ok, 'event kosong ditolak');
pastikan(!sahkanEvent(undefined).ok, 'event undefined ditolak');

// Event tagihan tidak boleh lolos hanya karena membawa sesiId.
pastikan(
  !sahkanEvent({ tipe: 'tagihan-baru', sesiId: 's1' }).ok,
  'tagihan-baru dengan sesiId saja tetap ditolak',
);

console.log(`OK ${jumlah} pemeriksaan event notifikasi`);
