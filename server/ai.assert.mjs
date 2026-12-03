// Pemeriksaan otomatis analisis sentimen AI di sisi server (DVN-19, DVN-21, DVN-22).
//
// Jalankan: node server/ai.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Memakai `model-edom.json` dan `sentiment.js`
// secara langsung.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  KATEGORI_ALASAN,
  LABEL_SENTIMEN,
  PESAN_AI_SERVER,
  analisisIzin,
  analisisIzinLengkap,
  analisisSentimenIzin,
  klasifikasiKategoriIzin,
  klasifikasiKategoriLlm,
  normalisasiKategoriLlm,
} = require('./lib/ai.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- Label sentimen model ---
pastikan(LABEL_SENTIMEN.includes('negatif'), 'negatif terdaftar');
pastikan(LABEL_SENTIMEN.includes('netral'), 'netral terdaftar');
pastikan(LABEL_SENTIMEN.includes('positif'), 'positif terdaftar');
pastikan(LABEL_SENTIMEN.length === 3, 'tepat tiga label sentimen');

// --- Inference lokal dengan model-edom.json ---
let hasil = analisisSentimenIzin(
  'Maaf pak saya tidak bisa masuk kelas karena sedang kurang enak badan dan perlu istirahat',
);
pastikan(hasil.ok === true, 'kalimat indonesia diprediksi');
pastikan(hasil.klasifikasiStatus === 'selesai', 'status selesai saat berhasil');
pastikan(
  LABEL_SENTIMEN.includes(hasil.hasilAnalisisAi.label),
  'label termasuk daftar sentimen',
);
pastikan(typeof hasil.hasilAnalisisAi.skor === 'number', 'skor berupa angka');
pastikan(
  typeof hasil.hasilAnalisisAi.ringkasan === 'string' &&
    hasil.hasilAnalisisAi.ringkasan.length > 0,
  'ringkasan terisi',
);
pastikan(hasil.hasilAnalisisAi.model === 'LinearSVC', 'nama model LinearSVC');

// Kalimat positif dari kosakata model.
hasil = analisisSentimenIzin('Alhamdulillah pembelajaran mudah dipahami dan sangat baik');
pastikan(hasil.ok === true, 'kalimat positif diprediksi');
pastikan(hasil.hasilAnalisisAi.label === 'positif', 'kalimat baik bernilai positif');

// Kalimat negatif dari kosakata model.
hasil = analisisSentimenIzin('Dosen sering terlambat dan penjelasan kurang jelas');
pastikan(hasil.ok === true, 'kalimat negatif diprediksi');
pastikan(hasil.hasilAnalisisAi.label === 'negatif', 'kalimat keluhan bernilai negatif');

// --- Penanganan input kosong dan kosakata tidak dikenal (DVN-22) ---
hasil = analisisSentimenIzin('');
pastikan(hasil.ok === false, 'kosong mengembalikan gagal');
pastikan(hasil.klasifikasiStatus === 'gagal', 'kosong berstatus gagal');
pastikan(hasil.pesan === PESAN_AI_SERVER.alasanKosong, 'pesan alasan kosong sesuai');

hasil = analisisSentimenIzin('   ');
pastikan(hasil.ok === false && hasil.klasifikasiStatus === 'gagal', 'spasi saja gagal');

hasil = analisisSentimenIzin('xyzzyxqwerty12345');
pastikan(hasil.ok === false, 'kosakata asing tidak melempar error');
pastikan(hasil.klasifikasiStatus === 'gagal', 'kosakata asing berstatus gagal');
pastikan(
  hasil.pesan === PESAN_AI_SERVER.kosakataTidakDikenal,
  'pesan kosakata asing sesuai',
);

// --- Klasifikasi kategori alasan (BR-S4-26 tambahan, terpisah dari sentimen) ---
pastikan(
  JSON.stringify(KATEGORI_ALASAN) ===
    JSON.stringify(['sakit', 'keadaan-keluarga', 'kegiatan-kampus', 'lainnya']),
  'daftar kategori alasan sesuai kontrak',
);

pastikan(
  klasifikasiKategoriIzin('Saya sakit demam dan harus istirahat') === 'sakit',
  'demam terklasifikasi sakit',
);
pastikan(
  klasifikasiKategoriIzin('Harus menemani nenek di rumah sakit') === 'sakit',
  'kata rumah sakit menang atas keluarga',
);
pastikan(
  klasifikasiKategoriIzin('Ada acara keluarga besar di luar kota') ===
    'keadaan-keluarga',
  'acara keluarga terklasifikasi keadaan-keluarga',
);
pastikan(
  klasifikasiKategoriIzin('Mengikuti lomba programming mewakili kampus') ===
    'kegiatan-kampus',
  'lomba kampus terklasifikasi kegiatan-kampus',
);
pastikan(
  klasifikasiKategoriIzin('Ada urusan mendesak yang tidak bisa ditinggalkan') ===
    'lainnya',
  'alasan tanpa kata kunci jatuh ke lainnya',
);
pastikan(
  klasifikasiKategoriIzin('') === undefined,
  'alasan kosong tidak punya kategori',
);
pastikan(
  klasifikasiKategoriIzin('   ') === undefined,
  'alasan spasi tidak punya kategori',
);

// Kategori tidak boleh bergantung pada sentimen: kalimat keluhan tetap 'sakit'.
pastikan(
  klasifikasiKategoriIzin('Dosen sering terlambat dan penjelasan kurang jelas') ===
    'lainnya',
  'kalimat keluhan tidak dipaksa jadi sakit',
);

// --- Hasil gabungan: sentimen DAN kategori dalam satu respons (DVN-21) ---
const gabungan = analisisIzin('Saya sakit demam tinggi sejak semalam');
pastikan(gabungan.ok === true, 'hasil gabungan berhasil');
pastikan(gabungan.klasifikasiStatus === 'selesai', 'hasil gabungan selesai');
pastikan(
  gabungan.kategoriAi === 'sakit',
  'hasil gabungan memuat kategori alasan',
);
pastikan(
  gabungan.hasilAnalisisAi && LABEL_SENTIMEN.includes(gabungan.hasilAnalisisAi.label),
  'hasil gabungan tetap memuat label sentimen',
);
pastikan(
  gabungan.hasilAnalisisAi.label !== gabungan.kategoriAi,
  'sentimen dan kategori adalah dua nilai berbeda',
);

const gabunganKosong = analisisIzin('');
pastikan(gabunganKosong.ok === false, 'gabungan kosong gagal');
pastikan(
  gabunganKosong.kategoriAi === undefined,
  'gabungan kosong tanpa kategori',
);
pastikan(
  gabunganKosong.klasifikasiStatus === 'gagal',
  'gabungan kosong berstatus gagal',
);

// --- Pemisahan kategori LLM eksternal dan sentimen model lokal ---
pastikan(
  normalisasiKategoriLlm('  `Keadaan Keluarga.` ') === 'keadaan-keluarga',
  'normalisasi jawaban LLM membersihkan tanda baca dan spasi',
);
pastikan(
  normalisasiKategoriLlm('bukan kategori') === undefined,
  'jawaban LLM di luar daftar ditolak',
);

const envLlm = {
  AI_BASE_URL: 'https://llm.contoh.id',
  AI_API_KEY: 'kunci-uji',
  AI_MODEL: 'gpt-5.6',
};

const kategoriDariLlm = await klasifikasiKategoriLlm('Ada urusan mendadak', {
  env: envLlm,
  fetchImpl: async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: 'kegiatan-kampus' } }],
    }),
  }),
});
pastikan(
  kategoriDariLlm === 'kegiatan-kampus',
  'klasifikasiKategoriLlm memakai kategori dari respons LLM',
);

const fallbackGagalHttp = await klasifikasiKategoriLlm(
  'Saya demam tinggi hari ini',
  {
    env: envLlm,
    fetchImpl: async () => ({ ok: false, status: 503 }),
  },
);
pastikan(
  fallbackGagalHttp === 'sakit',
  'klasifikasiKategoriLlm fallback ke kata kunci lokal saat HTTP gagal',
);

const fallbackTanpaEnv = await klasifikasiKategoriLlm(
  'Ada acara keluarga besar',
  { env: {} },
);
pastikan(
  fallbackTanpaEnv === 'keadaan-keluarga',
  'klasifikasiKategoriLlm fallback ke kata kunci lokal saat env kosong',
);

const lengkap = await analisisIzinLengkap(
  'Saya kurang enak badan dan penjelasan materi sulit dipahami',
  {
    env: envLlm,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'sakit' } }],
      }),
    }),
  },
);
pastikan(lengkap.ok === true, 'analisisIzinLengkap tetap selesai');
pastikan(
  lengkap.kategoriAi === 'sakit',
  'analisisIzinLengkap memakai kategori dari LLM',
);
pastikan(
  lengkap.hasilAnalisisAi && LABEL_SENTIMEN.includes(lengkap.hasilAnalisisAi.label),
  'analisisIzinLengkap tetap memakai model sentimen lokal',
);

const kategoriSaja = await analisisIzinLengkap('lomba PIMNAS', {
  env: envLlm,
  fetchImpl: async () => ({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: 'kegiatan-kampus' } }],
    }),
  }),
});
pastikan(
  kategoriSaja.ok === true && kategoriSaja.klasifikasiStatus === 'selesai',
  'kategori LLM berhasil tetap membuat klasifikasiStatus selesai walau sentimen unknown_vocabulary',
);
pastikan(
  kategoriSaja.kategoriAi === 'kegiatan-kampus',
  'kategoriAi tetap terisi saat sentimen tidak mengenal kosakata',
);
pastikan(
  kategoriSaja.hasilAnalisisAi === undefined,
  'hasilAnalisisAi tidak dipalsukan saat sentimen unknown_vocabulary',
);
pastikan(
  kategoriSaja.pesan ===
    'Analisis sentimen gagal, kata kata diluar kosakata model',
  'pesan peringatan sentimen di luar kosakata muncul saat hanya kategori yang berhasil',
);

console.log(`OK ${jumlah} pemeriksaan AI server`);
