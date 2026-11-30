// Pemeriksaan otomatis kontrak klien AI (DVN-19, DVN-22).
//
// Jalankan: node src/lib/ai-klien.assert.mjs
//
// Hanya fungsi murni, tanpa React, Firebase, dan jaringan.

import {
  PESAN_AI_KLIEN,
  bacaResponsKlasifikasi,
} from './ai-klien.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Hasil berhasil membawa kategori.
let hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategori: 'sakit',
});
pastikan(hasil.ok, 'selesai harus ok');
pastikan(hasil.kategori === 'sakit', 'kategori diteruskan');

// Kegagalan AI bukan kegagalan pengajuan: tetap mengembalikan pesan.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'gagal',
  kategori: null,
  pesan: 'Kuota AI habis, coba lagi nanti',
});
pastikan(!hasil.ok, 'gagal bukan ok');
pastikan(hasil.pesan.includes('Kuota'), 'pesan server diteruskan');

// 401 = sesi login berakhir, bukan kegagalan AI.
hasil = bacaResponsKlasifikasi(401, null);
pastikan(!hasil.ok, '401 bukan ok');
pastikan(hasil.pesan === PESAN_AI_KLIEN.bukanLogin, '401 jadi pesan login');

// 404 = izin belum tersimpan; beri tahu pengguna apa adanya.
hasil = bacaResponsKlasifikasi(404, { pesan: 'Pengajuan izin tidak ditemukan.' });
pastikan(!hasil.ok && hasil.pesan.includes('tidak ditemukan'), '404 diteruskan');

// 500 dan badan kosong jatuh ke pesan umum, bukan crash.
pastikan(!bacaResponsKlasifikasi(500, null).ok, '500 gagal');
pastikan(
  bacaResponsKlasifikasi(500, null).pesan === PESAN_AI_KLIEN.gagal,
  '500 memakai pesan umum',
);
pastikan(!bacaResponsKlasifikasi(200, null).ok, 'badan kosong gagal');
pastikan(!bacaResponsKlasifikasi(200, {}).ok, 'badan tanpa status gagal');

// Status selesai tapi kategori kosong dianggap gagal, bukan kategori kosong.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategori: null,
});
pastikan(!hasil.ok, 'selesai tanpa kategori dianggap gagal');

// Kategori di luar daftar ditolak.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategori: 'males',
});
pastikan(!hasil.ok, 'kategori asing ditolak');

console.log(`OK ${jumlah} pemeriksaan klien AI`);
