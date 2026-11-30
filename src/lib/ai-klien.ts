// Kontrak klien klasifikasi AI (DVN-19, DVN-22).
//
// Modul murni supaya bisa diperiksa `node src/lib/ai-klien.assert.mjs`.
// Pemanggilan jaringan ada di `ai.ts`.
//
// Sejak DVN-19, klasifikasi dilakukan lewat endpoint Vercel (`POST /api/ai`),
// bukan langsung ke provider. API key layanan AI tidak lagi ada di bundel
// aplikasi.

/** Kategori resmi Sprint 4 (BR-S4-26). */
export const KATEGORI_IZIN_KLIEN = ['izin', 'alpha', 'sakit'] as const;

export type KategoriIzinKlien = (typeof KATEGORI_IZIN_KLIEN)[number];

export const PESAN_AI_KLIEN = {
  bukanLogin: 'Sesi login berakhir, masuk ulang',
  gagal: 'Klasifikasi alasan tidak tersedia',
} as const;

export type HasilKlasifikasiKlien =
  | { ok: true; kategori: KategoriIzinKlien }
  | { ok: false; pesan: string };

type BadanKlasifikasi = {
  ok?: boolean;
  klasifikasiStatus?: string;
  kategori?: string | null;
  pesan?: string;
};

function kategoriDikenal(nilai: unknown): nilai is KategoriIzinKlien {
  return (
    typeof nilai === 'string' &&
    (KATEGORI_IZIN_KLIEN as readonly string[]).includes(nilai)
  );
}

/**
 * Respons endpoint menjadi hasil yang bisa ditampilkan.
 *
 * Kegagalan klasifikasi tidak pernah menggagalkan pengajuan izin (BR-S4-23),
 * jadi hasil `ok: false` di sini hanya berarti "tidak ada kategori", bukan
 * "pengajuan batal". Pemanggil wajib menyimpan pengajuan apa pun hasilnya.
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

  if (badan.klasifikasiStatus !== 'selesai' || !kategoriDikenal(badan.kategori)) {
    const pesan =
      typeof badan.pesan === 'string' && badan.pesan
        ? badan.pesan
        : PESAN_AI_KLIEN.gagal;

    return { ok: false, pesan };
  }

  return { ok: true, kategori: badan.kategori };
}
