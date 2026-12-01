// Pemeriksaan otomatis rute tujuan dan pengaturan tampilan notifikasi
// (DVN-24, DVN-25, DVN-27, DVN-28, DVN-29).
//
// Jalankan: node src/lib/notifikasi-tujuan.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  KONFIGURASI_NOTIFIKASI_ANDROID,
  tujuanNotifikasi,
} from './notifikasi-tujuan.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- DVN-25: setiap tipe punya tujuan halaman yang relevan ---
// Tagihan baru membuka halaman denda.
let hasil = tujuanNotifikasi('tagihan-baru', { tagihanId: 'denda_s1_u1' });
pastikan(hasil.ok, 'tagihan-baru punya tujuan');
pastikan(hasil.path === '/(praktikan)/denda', 'tagihan-baru ke halaman denda');
pastikan(hasil.params.tagihanId === 'denda_s1_u1', 'tagihanId dibawa');

// Pembayaran berhasil/gagal membuka riwayat pembayaran.
hasil = tujuanNotifikasi('pembayaran-berhasil', { tagihanId: 'denda_s1_u1' });
pastikan(hasil.ok && hasil.path === '/(praktikan)/pembayaran', 'berhasil ke riwayat pembayaran');

hasil = tujuanNotifikasi('pembayaran-gagal', { tagihanId: 'denda_s1_u1' });
pastikan(hasil.ok && hasil.path === '/(praktikan)/pembayaran', 'gagal ke riwayat pembayaran');

// Tipe sesi: sesi-dibuka dan jadwal-berubah membuka jadwal terkait.
hasil = tujuanNotifikasi('sesi-dibuka', { sesiId: 's1' });
pastikan(hasil.ok && hasil.path === '/(praktikan)/jadwal/s1', 'sesi-dibuka ke detail jadwal');

hasil = tujuanNotifikasi('jadwal-berubah', { sesiId: 's2' });
pastikan(hasil.ok && hasil.path === '/(praktikan)/jadwal/s2', 'jadwal-berubah ke detail jadwal');

// Izin keputusan membuka riwayat izin praktikan.
hasil = tujuanNotifikasi('izin-disetujui', { sesiId: 's3' });
pastikan(hasil.ok, 'izin punya tujuan');
pastikan(hasil.path === '/(praktikan)/izin', 'izin ke halaman izin');

hasil = tujuanNotifikasi('izin-ditolak', { sesiId: 's3' });
pastikan(hasil.ok && hasil.path === '/(praktikan)/izin', 'izin ditolak ke halaman izin');

// Tipe yang tidak dikenal tidak punya tujuan kosong: ditolak.
pastikan(!tujuanNotifikasi('tipe-asing', {}).ok, 'tipe asing ditolak');
pastikan(!tujuanNotifikasi('tagihan-baru', {}).ok, 'tanpa referensi ditolak');
pastikan(!tujuanNotifikasi(undefined, {}).ok, 'tipe undefined ditolak');
pastikan(!tujuanNotifikasi('sesi-dibuka', {}).ok, 'sesi tanpa id ditolak');

// Tujuan tidak boleh string kosong (AC DVN-25: "tujuan tidak kosong").
hasil = tujuanNotifikasi('tagihan-baru', { tagihanId: 'x' });
pastikan(hasil.path.length > 0, 'tujuan tidak kosong');

// --- DVN-28/29: konfigurasi tampilan Android ---
// Warna harus sama dengan token `primary` di src/constants/tokens.js,
// bukan warna hardcode terpisah.
pastikan(
  KONFIGURASI_NOTIFIKASI_ANDROID.warna === '#172554',
  'warna memakai token primary',
);
pastikan(
  typeof KONFIGURASI_NOTIFIKASI_ANDROID.ikon === 'string' &&
    KONFIGURASI_NOTIFIKASI_ANDROID.ikon.includes('icon.png'),
  'ikon berasal dari aset ikon aplikasi',
);
pastikan(
  typeof KONFIGURASI_NOTIFIKASI_ANDROID.saluran === 'string' &&
    KONFIGURASI_NOTIFIKASI_ANDROID.saluran.length > 0,
  'saluran android disebut',
);

console.log(`OK ${jumlah} pemeriksaan tujuan notifikasi`);
