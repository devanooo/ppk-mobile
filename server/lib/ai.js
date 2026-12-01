// Analisis sentimen alasan izin di sisi server memakai model lokal pengajar
// (`sentiment.js` + `model-edom.json`) (DVN-19, DVN-21, DVN-22).
//
// Modul murni supaya bisa diperiksa `node server/ai.assert.mjs`. Pemanggilan
// HTTP ada di `api/ai.js`.
//
// Hasil mengikuti kontrak `HasilAnalisisAiFirestore` di `src/types/firestore.ts`:
// { label, skor?, ringkasan?, model?, dianalisisPada }.

const modelEdom = require('./model-edom.json');
const { createSentimentClassifier } = require('./sentiment');

const LABEL_SENTIMEN = ['negatif', 'netral', 'positif'];

const PESAN_AI_SERVER = {
  alasanKosong: 'Alasan izin kosong',
  kosakataTidakDikenal: 'Alasan tidak memiliki kosakata yang dikenali model',
  gagalInference: 'Model sentimen gagal memproses alasan',
};

const klasifikasikan = createSentimentClassifier(modelEdom);

function labelSah(nilai) {
  return typeof nilai === 'string' && LABEL_SENTIMEN.includes(nilai);
}

/**
 * Menganalisis sentimen teks alasan izin secara lokal menggunakan `model-edom.json`.
 *
 * Kegagalan atau kosakata yang tidak dikenali tidak melempar pengecualian,
 * melainkan mengembalikan `{ ok: false, klasifikasiStatus: 'gagal', pesan }`
 * sesuai BR-S4-23 agar pengajuan izin tetap tersimpan.
 */
function analisisSentimenIzin(alasan) {
  const teks = typeof alasan === 'string' ? alasan.trim() : '';

  if (!teks) {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: PESAN_AI_SERVER.alasanKosong,
    };
  }

  try {
    const hasil = klasifikasikan(teks);

    if (hasil.status !== 'predicted' || !labelSah(hasil.label)) {
      return {
        ok: false,
        klasifikasiStatus: 'gagal',
        pesan: PESAN_AI_SERVER.kosakataTidakDikenal,
      };
    }

    const skorMaks = Array.isArray(hasil.scores)
      ? Math.max(...hasil.scores)
      : undefined;
    const skor =
      typeof skorMaks === 'number' && Number.isFinite(skorMaks)
        ? Number(skorMaks.toFixed(4))
        : undefined;

    return {
      ok: true,
      klasifikasiStatus: 'selesai',
      hasilAnalisisAi: {
        label: hasil.label,
        ...(skor !== undefined ? { skor } : {}),
        ringkasan: `Sentimen ${hasil.label}${skor !== undefined ? ` (skor ${skor.toFixed(2)})` : ''}`,
        model: modelEdom.algorithm || 'LinearSVC',
      },
    };
  } catch {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: PESAN_AI_SERVER.gagalInference,
    };
  }
}

module.exports = {
  LABEL_SENTIMEN,
  PESAN_AI_SERVER,
  analisisSentimenIzin,
};
