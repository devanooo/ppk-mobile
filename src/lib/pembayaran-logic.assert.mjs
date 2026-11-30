// Pemeriksaan otomatis aturan pembayaran (DVN-09, DVN-11).
//
// Jalankan: node src/lib/pembayaran-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React, Firebase, dan browser.

import {
  PESAN_PEMBAYARAN,
  bacaResponsPembayaran,
  urlPembayaranSah,
} from './pembayaran-aturan.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Respons sukses meneruskan orderId.
let hasil = bacaResponsPembayaran(201, {
  ok: true,
  orderId: 'denda_s1_u1_1',
  redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/abc',
});
pastikan(hasil.ok, 'sukses harus ok');
pastikan(hasil.orderId === 'denda_s1_u1_1', 'orderId diteruskan');

// 401 dianggap sesi habis, bukan kegagalan umum.
hasil = bacaResponsPembayaran(401, { pesan: 'Token tidak ada.' });
pastikan(!hasil.ok, '401 bukan ok');
pastikan(hasil.pesan === PESAN_PEMBAYARAN.bukanLogin, '401 menjadi pesan login');

// Pesan server diteruskan apa adanya.
hasil = bacaResponsPembayaran(409, { ok: false, pesan: 'Tagihan sudah dibayar.' });
pastikan(!hasil.ok && hasil.pesan === 'Tagihan sudah dibayar.', 'pesan server dipakai');

// Tanpa pesan, jatuh ke pesan umum.
hasil = bacaResponsPembayaran(500, { ok: false });
pastikan(!hasil.ok && hasil.pesan === PESAN_PEMBAYARAN.gagal, 'pesan cadangan');

// Badan kosong atau bukan objek tidak boleh lolos jadi "sukses".
pastikan(!bacaResponsPembayaran(200, null).ok, 'badan null ditolak');
pastikan(!bacaResponsPembayaran(200, {}).ok, 'badan kosong ditolak');
pastikan(
  !bacaResponsPembayaran(200, { ok: true }).ok,
  'ok tanpa orderId ditolak',
);
pastikan(
  !bacaResponsPembayaran(200, { ok: true, orderId: '' }).ok,
  'orderId kosong ditolak',
);
pastikan(
  !bacaResponsPembayaran(200, { ok: true, orderId: 123 }).ok,
  'orderId bukan string ditolak',
);

// URL pembayaran hanya https.
const snapUrl = 'https://app.sandbox.midtrans.com/snap/v2/vtweb/abc';
pastikan(urlPembayaranSah({ redirect_url: snapUrl }) === snapUrl, 'https diterima');
pastikan(
  urlPembayaranSah({ redirect_url: 'http://app.sandbox.midtrans.com/x' }) === null,
  'http ditolak',
);
pastikan(
  urlPembayaranSah({ redirect_url: 'javascript:alert(1)' }) === null,
  'javascript: ditolak',
);
pastikan(
  urlPembayaranSah({ redirect_url: 'https://evil.example.com/x' }) ===
    'https://evil.example.com/x',
  'domain diperiksa server, bukan client',
);
pastikan(urlPembayaranSah({}) === null, 'tanpa redirect_url ditolak');
pastikan(urlPembayaranSah(null) === null, 'badan null ditolak');

console.log(`OK ${jumlah} pemeriksaan pembayaran`);
