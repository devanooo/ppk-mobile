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

/**
 * Kategori alasan izin. Terpisah dari `kategori` (pilihan praktikan, NSW-16)
 * dan dari label sentimen: ini klasifikasi isi alasan oleh backend.
 *
 * Daftar mengikuti `KATEGORI_IZIN` di `src/lib/ai-pemetaan.ts` karena data
 * historis memakai nilai yang sama (`sakit`, `kegiatan-kampus`).
 */
const KATEGORI_ALASAN = [
  'sakit',
  'keadaan-keluarga',
  'kegiatan-kampus',
  'lainnya',
];

const PESAN_AI_SERVER = {
  alasanKosong: 'Alasan izin kosong',
  kosakataTidakDikenal: 'Alasan tidak memiliki kosakata yang dikenali model',
  gagalInference: 'Model sentimen gagal memproses alasan',
};

// Urutan menentukan pemenang saat beberapa kategori cocok. `sakit` didahulukan
// supaya "menemani nenek di rumah sakit" tetap terbaca sebagai sakit.
const KATA_KUNCI_KATEGORI = [
  {
    kategori: 'sakit',
    kata: [
      'sakit', 'demam', 'opname', 'rawat inap', 'rumah sakit', 'dokter',
      'klinik', 'puskesmas', 'vaksin', 'flu', 'tipes', 'dbd', 'pusing', 'mual',
    ],
  },
  {
    kategori: 'keadaan-keluarga',
    kata: [
      'keluarga', 'orang tua', 'ibu', 'ayah', 'nenek', 'kakek', 'saudara',
      'meninggal', 'wafat', 'pemakaman', 'pernikahan', 'adik', 'kakak',
    ],
  },
  {
    kategori: 'kegiatan-kampus',
    kata: [
      'kampus', 'lomba', 'kompetisi', 'seminar', 'workshop', 'organisasi',
      'himpunan', 'bem', 'hmj', 'kepanitiaan', 'asistensi', 'sidang',
    ],
  },
];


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

/**
 * Mengklasifikasikan isi alasan izin ke salah satu `KATEGORI_ALASAN`.
 *
 * Deterministik dan tanpa jaringan: model dari pengajar hanya memprediksi
 * sentimen, tidak memetakan kategori. Mengembalikan `undefined` untuk alasan
 * kosong supaya pemanggil tidak menulis kategori palsu.
 *
 * shortcut: pencocokan kata kunci, bukan model. Ganti dengan model
 * klasifikasi bila pengajar menyediakan bobotnya.
 */
function klasifikasiKategoriIzin(alasan) {
  const teks = typeof alasan === 'string' ? alasan.trim().toLowerCase() : '';

  if (!teks) return undefined;

  for (const { kategori, kata } of KATA_KUNCI_KATEGORI) {
    if (kata.some((potongan) => teks.includes(potongan))) return kategori;
  }

  return 'lainnya';
}

/**
 * Hasil lengkap analisis satu alasan: kategori dan sentimen.
 *
 * Keduanya independen — sentimen bisa gagal sementara kategori tetap terisi,
 * dan sebaliknya. `ok` mengikuti sentimen karena model pengajar yang menjadi
 * sumber utama analisis; kategori adalah pelengkap deterministik.
 */
function analisisIzin(alasan) {
  const sentimen = analisisSentimenIzin(alasan);
  const kategoriAi = klasifikasiKategoriIzin(alasan);

  return {
    ok: sentimen.ok,
    klasifikasiStatus: sentimen.klasifikasiStatus,
    ...(kategoriAi ? { kategoriAi } : {}),
    ...(sentimen.hasilAnalisisAi
      ? { hasilAnalisisAi: sentimen.hasilAnalisisAi }
      : {}),
    ...(sentimen.pesan ? { pesan: sentimen.pesan } : {}),
  };
}

module.exports = {
  KATEGORI_ALASAN,
  LABEL_SENTIMEN,
  PESAN_AI_SERVER,
  analisisIzin,
  analisisSentimenIzin,
  klasifikasiKategoriIzin,
};
