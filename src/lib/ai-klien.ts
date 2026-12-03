// Kontrak klien analisis sentimen AI (DVN-19, DVN-21, DVN-22).
//
// Modul murni supaya bisa diperiksa `node src/lib/ai-klien.assert.mjs`.
// Pemanggilan jaringan ada di `ai.ts`.
//
// Analisis dilakukan lewat endpoint Vercel (`POST /api/ai`) memakai
// `sentiment.js` + `model-edom.json`, sehingga tidak ada API key rahasia
// maupun bobot model di bundel aplikasi.

/** Kategori resmi Sprint 4 (BR-S4-26), dipakai juga oleh mock pengembangan. */
export const KATEGORI_IZIN_KLIEN = ['izin', 'alpha', 'sakit'] as const;

export type KategoriIzinKlien = (typeof KATEGORI_IZIN_KLIEN)[number];

/** Label sentimen dari `model-edom.json`. */
export const LABEL_SENTIMEN_KLIEN = ['negatif', 'netral', 'positif'] as const;

export type LabelSentimenKlien = (typeof LABEL_SENTIMEN_KLIEN)[number];

export type HasilAnalisisSentimenKlien = {
  label: LabelSentimenKlien;
  skor?: number;
  ringkasan?: string;
  model?: string;
  dianalisisPada?: string;
};

/**
 * Kategori isi alasan, ditulis backend. Berbeda dari `kategori` pada dokumen
 * izin (pilihan praktikan: izin/alpha/sakit) dan dari label sentimen.
 */
export const KATEGORI_ALASAN_KLIEN = [
  'sakit',
  'keadaan-keluarga',
  'kegiatan-kampus',
  'lainnya',
] as const;

export type KategoriAlasanKlien = (typeof KATEGORI_ALASAN_KLIEN)[number];

export const PESAN_AI_KLIEN = {
  bukanLogin: 'Sesi login berakhir, masuk ulang',
  gagal: 'Analisis sentimen alasan tidak tersedia',
  sentimenKosakataTidakDikenal:
    'Analisis sentimen gagal, kata kata diluar kosakata model',
} as const;

export type HasilKlasifikasiKlien =
  | {
      ok: true;
      hasilAnalisisAi?: HasilAnalisisSentimenKlien;
      /** Kategori isi alasan dari backend; `undefined` bila tak dikenali. */
      kategoriAi?: KategoriAlasanKlien;
      /** Alias `kategoriAi` untuk pemanggil lama. */
      kategori?: KategoriAlasanKlien;
      /** Pesan peringatan bila hanya kategori yang berhasil tanpa sentimen. */
      pesan?: string;
    }
  | {
      ok: false;
      pesan: string;
      /** Kategori tetap terisi walau sentimen gagal — keduanya independen. */
      kategoriAi?: KategoriAlasanKlien;
    };

type BadanKlasifikasi = {
  ok?: boolean;
  klasifikasiStatus?: string;
  kategoriAi?: string | null;
  hasilAnalisisAi?: {
    label?: string;
    skor?: number;
    ringkasan?: string;
    model?: string;
    dianalisisPada?: string;
  } | null;
  pesan?: string;
};

function labelSentimenDikenal(nilai: unknown): nilai is LabelSentimenKlien {
  return (
    typeof nilai === 'string' &&
    (LABEL_SENTIMEN_KLIEN as readonly string[]).includes(nilai)
  );
}

function kategoriAlasanDikenal(nilai: unknown): nilai is KategoriAlasanKlien {
  return (
    typeof nilai === 'string' &&
    (KATEGORI_ALASAN_KLIEN as readonly string[]).includes(nilai)
  );
}

/**
 * Respons endpoint menjadi hasil yang bisa ditampilkan.
 *
 * Kegagalan analisis tidak pernah menggagalkan pengajuan izin (BR-S4-23),
 * jadi hasil `ok: false` di sini hanya berarti "tidak ada hasil analisis",
 * bukan "pengajuan batal". Pemanggil wajib menyimpan pengajuan apa pun hasilnya.
 */
export function bacaResponsKlasifikasi(
  status: number,
  badan: BadanKlasifikasi | null,
): HasilKlasifikasiKlien {
  if (status === 401) {
    return { ok: false, pesan: PESAN_AI_KLIEN.bukanLogin };
  }

  if (!badan || typeof badan !== 'object') {
    return { ok: false, pesan: PESAN_AI_KLIEN.gagal };
  }

  // Kategori dibaca terpisah dari sentimen: keduanya independen dan boleh
  // salah satu gagal.
  const kategoriAi = kategoriAlasanDikenal(badan.kategoriAi)
    ? badan.kategoriAi
    : undefined;
  const kategori = kategoriAi ? { kategoriAi, kategori: kategoriAi } : {};

  if (badan.klasifikasiStatus !== 'selesai') {
    const pesan =
      typeof badan.pesan === 'string' && badan.pesan
        ? badan.pesan
        : PESAN_AI_KLIEN.gagal;

    return { ok: false, pesan, ...kategori };
  }

  const ai = badan.hasilAnalisisAi;
  if (ai && typeof ai === 'object' && labelSentimenDikenal(ai.label)) {
    return {
      ok: true,
      hasilAnalisisAi: {
        label: ai.label,
        ...(typeof ai.skor === 'number' ? { skor: ai.skor } : {}),
        ...(typeof ai.ringkasan === 'string' ? { ringkasan: ai.ringkasan } : {}),
        ...(typeof ai.model === 'string' ? { model: ai.model } : {}),
        ...(typeof ai.dianalisisPada === 'string'
          ? { dianalisisPada: ai.dianalisisPada }
          : {}),
      },
      ...kategori,
    };
  }

  if (kategoriAi) {
    const pesan =
      typeof badan.pesan === 'string' && badan.pesan
        ? badan.pesan
        : PESAN_AI_KLIEN.sentimenKosakataTidakDikenal;

    return { ok: true, ...kategori, pesan };
  }

  return { ok: false, pesan: PESAN_AI_KLIEN.gagal, ...kategori };
}
