// Tampilan tagihan denda untuk Praktikan (DVN-05, DVN-11).
//
// Modul murni: tanpa React dan tanpa Firebase, supaya bisa diperiksa dengan
// `node src/lib/tagihan-logic.assert.mjs`. Pembacaan Firestore ada di
// `tagihan-query.ts`.

import type { Timestamp } from 'firebase/firestore';

import type { TagihanFirestore } from '@/types/firestore';

export type Tagihan = TagihanFirestore & { id: string };

export const PESAN_TAGIHAN = {
  alasanTerlambat: 'Terlambat presensi melewati batas toleransi',
  alasanTidakDiketahui: 'Denda praktikum',
  nominalTidakValid: 'Nominal denda tidak valid',
} as const;

/**
 * Nominal rupiah tanpa desimal, mis. `10000` menjadi `"Rp10.000"`.
 *
 * Pemisah ribuan disusun manual, tidak memakai `Intl`, karena dukungan
 * `toLocaleString('id-ID')` berbeda antar engine JavaScript di perangkat.
 */
export function formatRupiah(nominal: number): string {
  if (!Number.isFinite(nominal)) return PESAN_TAGIHAN.nominalTidakValid;

  const bulat = Math.round(Math.abs(nominal));
  const ribuan = String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const tanda = nominal < 0 ? '-' : '';

  return `${tanda}Rp${ribuan}`;
}

/** Alasan tagihan dari field `alasan` yang tersimpan, atau turunan dari nominal. */
export function alasanTagihan(
  tagihan: Pick<TagihanFirestore, 'nominal'> & { alasan?: string },
): string {
  if (typeof tagihan.alasan === 'string' && tagihan.alasan.trim().length > 0) {
    return tagihan.alasan.trim();
  }

  return tagihan.nominal > 0
    ? PESAN_TAGIHAN.alasanTerlambat
    : PESAN_TAGIHAN.alasanTidakDiketahui;
}

/** Timestamp Firestore menjadi Date; nilai kosong menjadi epoch. */
export function tanggalTagihan(
  tagihan: Pick<TagihanFirestore, 'dibuatPada'>,
): Date {
  const nilai = tagihan.dibuatPada as unknown;

  if (nilai && typeof (nilai as Timestamp).toDate === 'function') {
    return (nilai as Timestamp).toDate();
  }

  return new Date(0);
}

/**
 * Label status tagihan untuk ditampilkan (DVN-11).
 *
 * NFR-S4-09: status tidak hanya dibedakan lewat warna, jadi setiap status punya
 * teks. Status di luar kontrak tetap berlabel alih-alih kosong, supaya chip di
 * layar tidak tampil tanpa teks bila backend mengirim nilai yang belum dikenal.
 */
export function labelStatusTagihan(status: string): string {
  switch (status) {
    case 'belum-dibayar':
      return 'Belum dibayar';
    case 'pending':
      return 'Menunggu pembayaran';
    case 'dibayar':
      return 'Lunas';
    case 'gagal':
      return 'Pembayaran gagal';
    default:
      return `Status: ${status}`;
  }
}

/**
 * Tanggal tagihan dalam format singkat `d/m/yyyy` untuk daftar.
 *
 * Disusun manual, bukan `toLocaleDateString`, karena dukungan locale berbeda
 * antar engine JavaScript di perangkat. Tanggal rusak jatuh ke tanda strip, bukan
 * "Invalid Date" yang tampil ke pengguna.
 */
export function tanggalTagihanSingkat(
  nilai: Pick<TagihanFirestore, 'dibuatPada'> | null,
): string {
  const tanggal = nilai ? tanggalTagihan(nilai) : null;

  if (!tanggal || Number.isNaN(tanggal.getTime()) || tanggal.getTime() === 0) {
    return '—';
  }

  return `${tanggal.getDate()}/${tanggal.getMonth() + 1}/${tanggal.getFullYear()}`;
}

/**
 * Mengurutkan daftar tagihan terbaru lebih dulu di klien agar query Firestore
 * tidak bergantung pada composite index (`where` + `orderBy`).
 */
export function urutkanTagihan<T extends Pick<TagihanFirestore, 'dibuatPada'>>(
  daftar?: readonly T[] | null,
): T[] {
  if (!daftar || daftar.length === 0) return [];

  return [...daftar].sort(
    (a, b) => tanggalTagihan(b).getTime() - tanggalTagihan(a).getTime(),
  );
}
