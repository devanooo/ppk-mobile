// Pembacaan tagihan denda dari Firestore (DVN-05, DVN-11).
//
// Dipisah dari `tagihan.ts` karena `tagihan.ts` harus tetap murni agar bisa
// diperiksa `node src/lib/tagihan-logic.assert.mjs`.
//
// Penulisan tagihan bukan di sini: backend Vercel memakai Firebase Admin SDK,
// karena Security Rules menutup akses tulis client.

import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
} from 'firebase/firestore';

import type { TagihanFirestore } from '@/types/firestore';

import { pesanDariGalat } from './izin-aturan';
import type { Tagihan } from './tagihan';

export type HasilMuatTagihan =
  | { ok: true; data: Tagihan[] }
  | { ok: false; pesan: string };

/**
 * Mendengarkan tagihan milik satu praktikan, terbaru lebih dulu.
 *
 * Butuh Security Rules yang mengizinkan praktikan membaca tagihannya sendiri.
 * Sampai aturan itu dibuka, listener menerima `permission-denied` dan
 * mengembalikan `{ ok: false }` dengan pesan yang bisa ditampilkan.
 */
export function dengarkanTagihanPraktikan(
  db: Firestore,
  praktikanId: string,
  onData: (hasil: HasilMuatTagihan) => void,
): () => void {
  const kueri = query(
    collection(db, 'tagihan'),
    where('praktikanId', '==', praktikanId),
    orderBy('dibuatPada', 'desc'),
  );

  return onSnapshot(
    kueri,
    (snapshot) => {
      const data = snapshot.docs.map((dokumen) => ({
        id: dokumen.id,
        ...(dokumen.data() as TagihanFirestore),
      }));

      onData({ ok: true, data });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanDariGalat(galat) });
    },
  );
}
