// Pemeriksaan otomatis pemetaan respons AI di sisi server (DVN-19, DVN-22).
//
// Jalankan: node server/ai.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Hanya pengambilan kategori dan pemetaan
// kegagalan.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  KATEGORI_IZIN_SERVER,
  ambilKategori,
  petakanStatusAi,
} = require('./lib/ai.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- Kategori resmi Sprint 4: izin, alpha, sakit ---
pastikan(KATEGORI_IZIN_SERVER.includes('izin'), 'izin terdaftar');
pastikan(KATEGORI_IZIN_SERVER.includes('alpha'), 'alpha terdaftar');
pastikan(KATEGORI_IZIN_SERVER.includes('sakit'), 'sakit terdaftar');
pastikan(KATEGORI_IZIN_SERVER.length === 3, 'tepat tiga kategori');

// --- Pengambilan kategori dari jawaban model ---
// Bentuk kanonik.
pastikan(ambilKategori('sakit') === 'sakit', 'kata bersih diterima');
// Model sering menambahkan titik, kutip, atau spasi.
pastikan(ambilKategori('Sakit.') === 'sakit', 'titik dan huruf besar dirapikan');
pastikan(ambilKategori(' "alpha" ') === 'alpha', 'kutip dan spasi dirapikan');
pastikan(ambilKategori('`izin`') === 'izin', 'backtick dirapikan');
pastikan(ambilKategori('SAKIT\n') === 'sakit', 'baris baru dirapikan');

// Jawaban yang menyebut kategori di dalam kalimat tetap dikenali.
pastikan(
  ambilKategori('Kategori: sakit.') === 'sakit',
  'kategori dalam kalimat dikenali',
);

// Jawaban di luar daftar ditolak, bukan ditebak jadi 'lainnya'.
pastikan(ambilKategori('males') === undefined, 'kategori asing ditolak');
pastikan(ambilKategori('') === undefined, 'kosong ditolak');
pastikan(ambilKategori(undefined) === undefined, 'undefined ditolak');
pastikan(ambilKategori(null) === undefined, 'null ditolak');

// --- Pemetaan status HTTP ke pesan kegagalan (DVN-22) ---
// Kegagalan tidak boleh melempar; harus menghasilkan status yang bisa disimpan.
let hasil = petakanStatusAi(200);
pastikan(hasil.ok === true, '200 berhasil');

hasil = petakanStatusAi(401);
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', '401 gagal');
pastikan(hasil.pesan.length > 0, '401 punya pesan');

hasil = petakanStatusAi(403);
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', '403 gagal');

hasil = petakanStatusAi(429);
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', '429 gagal');
pastikan(
  hasil.pesan.toLowerCase().includes('kuota') ||
    hasil.pesan.toLowerCase().includes('coba'),
  '429 menjelaskan kuota atau minta coba lagi',
);

hasil = petakanStatusAi(500);
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', '500 gagal');

// Timeout juga kegagalan yang tersimpan, bukan pengecualian.
hasil = petakanStatusAi(0, true);
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', 'timeout gagal');
pastikan(hasil.pesan.length > 0, 'timeout punya pesan');

console.log(`OK ${jumlah} pemeriksaan AI server`);
