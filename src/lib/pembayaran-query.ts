// Pembacaan riwayat pembayaran dari Firestore (DVN-26, DVN-12, DVN-13).
//
// Dipisah dari `pembayaran-aturan.ts` (yang harus tetap murni agar bisa
// diperiksa `node`) dan dari `pembayaran.ts` (yang memanggil endpoint Snap).
//
// Penulisan status pembayaran bukan di sini: hanya webhook Midtrans lewat
// backend Vercel yang boleh mengubahnya. Client hanya membaca.

import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type Firestore,
} from 'firebase/firestore';

import type { PembayaranFirestore } from '@/types/firestore';

import { pesanDariGalat } from './izin-aturan';
import { urutkanPembayaran } from './pembayaran-aturan';

export type Pembayaran = PembayaranFirestore & { id: string };

export type HasilMuatPembayaran =
  | { ok: true; data: Pembayaran[] }
  | { ok: false; pesan: string };

/**
 * Mendengarkan riwayat pembayaran milik satu praktikan, terbaru lebih dulu.
 *
 * Tanpa `orderBy` di query karena Firestore menuntut index komposit untuk
 * `where` + `orderBy` pada field berbeda; pengurutan dilakukan di klien
 * (`urutkanPembayaran`) yang sudah diuji tanpa Firebase.
 *
 * Butuh Security Rules yang mengizinkan praktikan membaca pembayarannya
 * sendiri. Sampai aturan itu dibuka, listener menerima `permission-denied` dan
 * mengembalikan `{ ok: false }` yang bisa ditampilkan sebagai state gagal.
 */
export function dengarkanPembayaranPraktikan(
  db: Firestore,
  praktikanId: string,
  onData: (hasil: HasilMuatPembayaran) => void,
): () => void {
  const kueri = query(
    collection(db, 'pembayaran'),
    where('praktikanId', '==', praktikanId),
  );

  return onSnapshot(
    kueri,
    (snapshot) => {
      const data = snapshot.docs.map((dokumen) => ({
        id: dokumen.id,
        ...(dokumen.data() as PembayaranFirestore),
      }));

      onData({ ok: true, data: urutkanPembayaran(data) });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanDariGalat(galat) });
    },
  );
}

/**
 * Mendengarkan satu transaksi pembayaran sampai statusnya berubah.
 *
 * Dipakai setelah praktikan kembali dari halaman Snap: status berubah dari
 * `pending` menjadi `success`/`failed` karena webhook, tanpa reload. Dokumen
 * dibaca langsung lewat ID `orderId` (ID dokumen `pembayaran` = `orderId`),
 * bukan query seluruh koleksi.
 */
export function dengarkanPembayaranByOrder(
  db: Firestore,
  orderId: string,
  onData: (hasil: HasilMuatPembayaran) => void,
): () => void {
  return onSnapshot(
    doc(db, 'pembayaran', orderId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ ok: true, data: [] });
        return;
      }

      onData({
        ok: true,
        data: [
          {
            id: snapshot.id,
            ...(snapshot.data() as PembayaranFirestore),
          },
        ],
      });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanDariGalat(galat) });
    },
  );
}
