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

const MODEL_LLM_BAWAAN = 'gpt-5.6';
const BATAS_WAKTU_LLM_MS = 8000;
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
  sentimenKosakataTidakDikenal:
    'Analisis sentimen gagal, kata kata diluar kosakata model',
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

function normalisasiKategoriLlm(teks) {
  if (typeof teks !== 'string') return undefined;

  const rapi = teks
    .toLowerCase()
    .replace(/["'`*.]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  return KATEGORI_ALASAN.includes(rapi) ? rapi : undefined;
}

function bacaKonfigurasiLlm(env = process.env) {
  const baseUrl = env.AI_BASE_URL || env.EXPO_PUBLIC_AI_BASE_URL;
  const apiKey = env.AI_API_KEY || env.EXPO_PUBLIC_AI_API_KEY;
  const model =
    env.AI_MODEL || env.EXPO_PUBLIC_AI_MODEL || MODEL_LLM_BAWAAN;

  if (!baseUrl || !apiKey) return null;

  return { baseUrl: baseUrl.replace(/\/$/, ''), apiKey, model };
}

/**
 * Mengklasifikasikan kategori alasan izin melalui API LLM (OpenAI Chat
 * Completions) sesuai konfigurasi `AI_BASE_URL`, `AI_API_KEY`, dan `AI_MODEL`.
 * Jika LLM belum dikonfigurasi, timeout, atau respons tidak valid, fallback
 * ke pencocokan kata kunci lokal agar `kategoriAi` tetap tersedia.
 */
async function klasifikasiKategoriLlm(
  alasan,
  { fetchImpl = globalThis.fetch, env = process.env } = {},
) {
  const teks = typeof alasan === 'string' ? alasan.trim() : '';
  if (!teks) return undefined;

  const konfigurasi = bacaKonfigurasiLlm(env);
  if (!konfigurasi || typeof fetchImpl !== 'function') {
    return klasifikasiKategoriIzin(teks);
  }

  const controller = new AbortController();
  const pengaturWaktu = setTimeout(() => controller.abort(), BATAS_WAKTU_LLM_MS);

  try {
    const respons = await fetchImpl(`${konfigurasi.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${konfigurasi.apiKey}`,
      },
      body: JSON.stringify({
        model: konfigurasi.model,
        temperature: 0,
        max_tokens: 16,
        messages: [
          {
            role: 'system',
            content:
              'Klasifikasikan alasan izin praktikum ke tepat satu kategori berikut: ' +
              `${KATEGORI_ALASAN.join(', ')}. Jawab hanya dengan satu kata kategori tanpa penjelasan.`,
          },
          { role: 'user', content: teks },
        ],
      }),
      signal: controller.signal,
    });

    if (!respons.ok) {
      return klasifikasiKategoriIzin(teks);
    }

    const badan = await respons.json().catch(() => null);
    const konten = badan?.choices?.[0]?.message?.content;
    return normalisasiKategoriLlm(konten) ?? klasifikasiKategoriIzin(teks);
  } catch {
    return klasifikasiKategoriIzin(teks);
  } finally {
    clearTimeout(pengaturWaktu);
  }
}

function gabungkanHasil(sentimen, kategoriAi) {
  const berhasil = sentimen.ok || Boolean(kategoriAi);
  const pesanParsial =
    !sentimen.ok && Boolean(kategoriAi)
      ? sentimen.pesan === PESAN_AI_SERVER.kosakataTidakDikenal
        ? PESAN_AI_SERVER.sentimenKosakataTidakDikenal
        : sentimen.pesan
      : undefined;
  const pesan = berhasil ? pesanParsial : sentimen.pesan;

  return {
    ok: berhasil,
    klasifikasiStatus: berhasil ? 'selesai' : 'gagal',
    ...(kategoriAi ? { kategoriAi } : {}),
    ...(sentimen.hasilAnalisisAi
      ? { hasilAnalisisAi: sentimen.hasilAnalisisAi }
      : {}),
    ...(pesan ? { pesan } : {}),
  };
}

/**
 * Hasil lengkap analisis satu alasan (sinkron, tanpa jaringan): kategori lokal
 * dan sentimen lokal.
 */
function analisisIzin(alasan) {
  return gabungkanHasil(
    analisisSentimenIzin(alasan),
    klasifikasiKategoriIzin(alasan),
  );
}

/**
 * Hasil lengkap analisis satu alasan: sentimen dijalankan lokal memakai
 * `model-edom.json`, sedangkan klasifikasi kategori memakai API LLM (dengan
 * fallback kata kunci lokal bila LLM bermasalah).
 */
async function analisisIzinLengkap(alasan, opsi) {
  const sentimen = analisisSentimenIzin(alasan);
  const kategoriAi = await klasifikasiKategoriLlm(alasan, opsi);

  return gabungkanHasil(sentimen, kategoriAi);
}

module.exports = {
  KATEGORI_ALASAN,
  LABEL_SENTIMEN,
  PESAN_AI_SERVER,
  analisisIzin,
  analisisIzinLengkap,
  analisisSentimenIzin,
  klasifikasiKategoriIzin,
  klasifikasiKategoriLlm,
  normalisasiKategoriLlm,
};
