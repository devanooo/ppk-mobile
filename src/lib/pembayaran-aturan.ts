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

/**
 * Label status pembayaran untuk ditampilkan (DVN-26).
 *
 * AC DVN-12/26: status tampil dan tidak hanya dibedakan lewat warna. Status di
 * luar kontrak tetap berlabel, bukan kosong, supaya layar tidak menampilkan
 * chip tanpa teks bila backend mengirim nilai yang belum dikenal.
 */
export function labelStatusPembayaran(status: string): string {
  switch (status) {
    case 'pending':
      return 'Menunggu pembayaran';
    case 'success':
      return 'Pembayaran berhasil';
    case 'failed':
      return 'Pembayaran gagal';
    default:
      return `Status: ${status}`;
  }
}

/** Timestamp Firestore atau Date menjadi millis untuk pengurutan. */
function millis(nilai: unknown): number {
  if (nilai instanceof Date) return nilai.getTime();
  if (
    nilai &&
    typeof (nilai as { toDate?: unknown }).toDate === 'function'
  ) {
    return (nilai as { toDate: () => Date }).toDate().getTime();
  }
  if (typeof nilai === 'number') return nilai;

  return 0;
}

export type BarisPembayaran = { id: string; dibuatPada?: unknown };

/**
 * Mengurutkan riwayat pembayaran terbaru lebih dulu (DVN-26).
 *
 * Firestore hanya menjamin urutan pada query dengan `orderBy`; hasil listener
 * berubah urutan, jadi pengurutan ulang dilakukan di klien tanpa memutasi
 * array milik snapshot.
 */
export function urutkanPembayaran<T extends BarisPembayaran>(
  daftar?: readonly T[] | null,
): T[] {
  if (!daftar || daftar.length === 0) return [];

  return [...daftar].sort(
    (a, b) => millis(b.dibuatPada) - millis(a.dibuatPada),
  );
}
