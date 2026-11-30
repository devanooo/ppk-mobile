// Aturan pembayaran yang murni (tanpa React, tanpa Firebase, tanpa browser).
//
// Dipisah supaya bisa diperiksa `node src/lib/pembayaran-logic.assert.mjs`.
// Klien jaringan ada di `pembayaran.ts`.

export const PESAN_PEMBAYARAN = {
  belumSiap: 'Layanan pembayaran belum tersedia, coba lagi nanti',
  gagal: 'Gagal memulai pembayaran',
  dibatalkan: 'Pembayaran dibatalkan',
  bukanLogin: 'Sesi login berakhir, masuk ulang',
} as const;

export type HasilMulaiPembayaran =
  | { ok: true; orderId: string }
  | { ok: false; pesan: string };

export type ResponsSnap = {
  ok?: boolean;
  pesan?: string;
  orderId?: string;
  redirect_url?: string;
  token?: string;
};

/**
 * Respons server menjadi hasil yang bisa ditampilkan layar.
 *
 * Server yang mengembalikan `ok: false` selalu membawa `pesan` berbahasa
 * Indonesia; pesan itu diteruskan apa adanya supaya layar tidak menebak.
 */
export function bacaResponsPembayaran(
  status: number,
  badan: ResponsSnap | null,
): HasilMulaiPembayaran {
  if (status === 401) return { ok: false, pesan: PESAN_PEMBAYARAN.bukanLogin };

  if (!badan || typeof badan !== 'object') {
    return { ok: false, pesan: PESAN_PEMBAYARAN.gagal };
  }

  if (!badan.ok || typeof badan.orderId !== 'string' || !badan.orderId) {
    const pesan =
      typeof badan.pesan === 'string' && badan.pesan
        ? badan.pesan
        : PESAN_PEMBAYARAN.gagal;

    return { ok: false, pesan };
  }

  return { ok: true, orderId: badan.orderId };
}

/** Hanya URL https yang boleh dibuka sebagai halaman pembayaran. */
export function urlPembayaranSah(badan: ResponsSnap | null): string | null {
  const tujuan = badan?.redirect_url;

  if (typeof tujuan !== 'string') return null;
  if (!/^https:\/\/[^\s]+$/i.test(tujuan)) return null;

  return tujuan;
}
