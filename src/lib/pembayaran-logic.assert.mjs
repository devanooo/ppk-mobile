// Pemeriksaan otomatis aturan pembayaran (DVN-09, DVN-11).
//
// Jalankan: node src/lib/pembayaran-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React, Firebase, dan browser.

import {
  PESAN_PEMBAYARAN,
  bacaResponsPembayaran,
  labelStatusPembayaran,
  urlPembayaranSah,
  urutkanPembayaran,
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

// =========================================================
// DVN-26: tampilan status pembayaran dan urutan riwayat
// =========================================================

// Setiap status kontrak punya label yang bisa dibaca pengguna.
pastikan(
  labelStatusPembayaran('pending').toLowerCase().includes('menunggu'),
  'pending berlabel menunggu',
);
pastikan(
  labelStatusPembayaran('success').toLowerCase().includes('berhasil'),
  'success berlabel berhasil',
);
pastikan(
  labelStatusPembayaran('failed').toLowerCase().includes('gagal'),
  'failed berlabel gagal',
);

// Status di luar kontrak tidak menampilkan teks kosong.
const asing = labelStatusPembayaran('status-asing');
pastikan(typeof asing === 'string' && asing.length > 0, 'status asing tetap berlabel');
pastikan(asing !== labelStatusPembayaran('success'), 'status asing tidak menyamar berhasil');

// Riwayat diurutkan terbaru lebih dulu, tidak bergantung urutan Firestore.
const daftar = [
  { id: 'a', dibuatPada: new Date('2026-11-01T00:00:00Z') },
  { id: 'c', dibuatPada: new Date('2026-11-30T00:00:00Z') },
  { id: 'b', dibuatPada: new Date('2026-11-15T00:00:00Z') },
];
const urut = urutkanPembayaran(daftar);
pastikan(urut[0].id === 'c', 'terbaru lebih dulu');
pastikan(urut[1].id === 'b', 'urutan tengah benar');
pastikan(urut[2].id === 'a', 'terlama terakhir');

// Tidak mengubah array masukan (listener Firestore bisa memakai ulang).
pastikan(daftar[0].id === 'a', 'array masukan tidak dimutasi');

// Daftar kosong tidak melempar error.
pastikan(urutkanPembayaran([]).length === 0, 'daftar kosong aman');
pastikan(urutkanPembayaran(undefined).length === 0, 'undefined aman');

console.log(`OK ${jumlah} pemeriksaan pembayaran`);
