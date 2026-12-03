// Pemeriksaan otomatis kontrak klien AI (DVN-19, DVN-21, DVN-22).
//
// Jalankan: node src/lib/ai-klien.assert.mjs
//
// Hanya fungsi murni, tanpa React, Firebase, dan jaringan.

import {
  LABEL_SENTIMEN_KLIEN,
  PESAN_AI_KLIEN,
  bacaResponsKlasifikasi,
} from './ai-klien.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// Label sentimen model.
pastikan(LABEL_SENTIMEN_KLIEN.length === 3, 'tepat tiga label sentimen');

// Hasil berhasil membawa hasilAnalisisAi dari model sentimen.
let hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  hasilAnalisisAi: {
    label: 'negatif',
    skor: 0.8421,
    ringkasan: 'Sentimen negatif (skor 0.84)',
    model: 'LinearSVC',
  },
});
pastikan(hasil.ok, 'selesai dengan hasilAnalisisAi harus ok');
pastikan(hasil.hasilAnalisisAi.label === 'negatif', 'label sentimen diteruskan');
pastikan(hasil.hasilAnalisisAi.skor === 0.8421, 'skor diteruskan');
// Sentimen TIDAK boleh bocor ke kategori: dua nilai berbeda.
pastikan(
  hasil.kategori === undefined,
  'label sentimen tidak dipakai sebagai kategori',
);
pastikan(hasil.kategoriAi === undefined, 'tanpa kategoriAi tetap ok');

// Respons server lengkap: kategori alasan DAN sentimen.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategoriAi: 'sakit',
  hasilAnalisisAi: { label: 'negatif', skor: 0.7149, model: 'LinearSVC' },
});
pastikan(hasil.ok, 'kategori + sentimen harus ok');
pastikan(hasil.kategoriAi === 'sakit', 'kategoriAi diteruskan apa adanya');
pastikan(hasil.kategori === 'sakit', 'kategori memakai kategoriAi');
pastikan(hasil.hasilAnalisisAi.label === 'negatif', 'sentimen tetap terpisah');

// Kategori tidak dikenal ditolak, bukan diteruskan mentah.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategoriAi: 'positif',
  hasilAnalisisAi: { label: 'netral' },
});
pastikan(hasil.ok, 'kategori tak dikenal tidak menggagalkan');
pastikan(hasil.kategoriAi === undefined, 'label sentimen bukan kategori sah');
pastikan(hasil.kategori === undefined, 'kategori tidak diisi nilai tak sah');

// Sentimen gagal tapi kategori tetap ada.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'gagal',
  kategoriAi: 'lainnya',
  hasilAnalisisAi: null,
  pesan: 'Alasan tidak memiliki kosakata yang dikenali model',
});
pastikan(hasil.ok === false, 'sentimen gagal tetap ok:false');
pastikan(hasil.kategoriAi === 'lainnya', 'kategori tetap terbaca saat sentimen gagal');

// Kegagalan AI bukan kegagalan pengajuan: tetap mengembalikan pesan.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'gagal',
  hasilAnalisisAi: null,
  pesan: 'Alasan tidak memiliki kosakata yang dikenali model',
});
pastikan(!hasil.ok, 'gagal bukan ok');
pastikan(hasil.pesan.includes('kosakata'), 'pesan server diteruskan');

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

// Status selesai tapi hasil kosong dianggap gagal.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  hasilAnalisisAi: null,
});
pastikan(!hasil.ok, 'selesai tanpa hasilAnalisisAi dianggap gagal');

// Kategori saja berhasil walau sentimen kosong (unknown_vocabulary).
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  kategoriAi: 'kegiatan-kampus',
  hasilAnalisisAi: null,
});
pastikan(
  hasil.ok &&
    hasil.kategoriAi === 'kegiatan-kampus' &&
    hasil.pesan === 'Analisis sentimen gagal, kata kata diluar kosakata model',
  'kategoriAi saja dengan status selesai tetap ok:true dan membawa pesan sentimen',
);

// Label di luar daftar ditolak.
hasil = bacaResponsKlasifikasi(200, {
  ok: true,
  klasifikasiStatus: 'selesai',
  hasilAnalisisAi: { label: 'marah' },
});
pastikan(!hasil.ok, 'label asing ditolak');

console.log(`OK ${jumlah} pemeriksaan klien AI`);
