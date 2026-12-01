// Pemeriksaan otomatis analisis sentimen AI di sisi server (DVN-19, DVN-21, DVN-22).
//
// Jalankan: node server/ai.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Memakai `model-edom.json` dan `sentiment.js`
// secara langsung.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const {
  LABEL_SENTIMEN,
  PESAN_AI_SERVER,
  analisisSentimenIzin,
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

console.log(`OK ${jumlah} pemeriksaan AI server`);
