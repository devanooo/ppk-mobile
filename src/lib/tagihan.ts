// Tampilan tagihan denda untuk Praktikan (DVN-05, DVN-11).
//
// Modul murni: tanpa React dan tanpa Firebase, supaya bisa diperiksa dengan
// `node src/lib/tagihan-logic.assert.mjs`. Pembacaan Firestore ada di
// `tagihan-query.ts`.
//
// Schema `tagihan` tidak punya field `alasan` (docs/database/firestore-schema.md
// bagian 4.8, dikunci docs/decisions/sprint-4-technical-decisions.md §2.2).
// Alasan karena itu diturunkan dari nominal, bukan disimpan.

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

/** Alasan tagihan diturunkan dari nominal, karena schema tidak menyimpannya. */
export function alasanTagihan(
  tagihan: Pick<TagihanFirestore, 'nominal'>,
): string {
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
