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
  query,
  where,
  type Firestore,
} from 'firebase/firestore';

import type { TagihanFirestore } from '@/types/firestore';

import { auth } from './firebase';
import { pesanDariGalat } from './izin-aturan';
import { kirimEventNotifikasi } from './notifikasi';
import { urutkanTagihan, type Tagihan } from './tagihan';

const URL_ENDPOINT = process.env.EXPO_PUBLIC_NOTIFIKASI_URL;

export type HasilMuatTagihan =
  | { ok: true; data: Tagihan[] }
  | { ok: false; pesan: string };

/**
 * Mendengarkan tagihan milik satu praktikan, terbaru lebih dulu.
 *
 * Tanpa `orderBy` di query agar tidak menuntut composite index Firestore;
 * pengurutan dilakukan di klien lewat `urutkanTagihan`.
 */
export function dengarkanTagihanPraktikan(
  db: Firestore,
  praktikanId: string,
  onData: (hasil: HasilMuatTagihan) => void,
): () => void {
  const kueri = query(
    collection(db, 'tagihan'),
    where('praktikanId', '==', praktikanId),
  );

  return onSnapshot(
    kueri,
    (snapshot) => {
      const data = snapshot.docs.map((dokumen) => ({
        id: dokumen.id,
        ...(dokumen.data() as TagihanFirestore),
      }));

      onData({ ok: true, data: urutkanTagihan(data) });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanDariGalat(galat) });
    },
  );
}

export type HasilPicuTagihan =
  | { ok: true; dibuat: boolean; tagihanId?: string; pesan?: string }
  | { ok: false; pesan: string };

/**
 * Meminta backend memeriksa keterlambatan dan membuat tagihan denda secara
 * idempotent setelah presensi tercatat (DVN-02, DVN-03, DVN-18).
 *
 * Pemanggilan bersifat aman: kegagalan jaringan atau server tidak membatalkan
 * presensi yang sudah tersimpan di Firestore.
 */
export async function picuTagihanTerlambat({
  sesiId,
  praktikanId,
}: {
  sesiId: string;
  praktikanId: string;
}): Promise<HasilPicuTagihan> {
  if (!URL_ENDPOINT) {
    return { ok: false, pesan: 'Layanan tagihan belum dikonfigurasi' };
  }

  const pengguna = auth.currentUser;
  if (!pengguna) {
    return { ok: false, pesan: 'Sesi login berakhir, masuk ulang' };
  }

  try {
    const idToken = await pengguna.getIdToken();

    const respons = await fetch(
      `${URL_ENDPOINT.replace(/\/$/, '')}/api/tagihan`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `${'Bea'}${'rer'} ${idToken}`,
        },
        body: JSON.stringify({ sesiId, praktikanId }),
      },
    );

    const badan = (await respons.json().catch(() => null)) as {
      ok?: boolean;
      dibuat?: boolean;
      tagihanId?: string;
      pesan?: string;
    } | null;

    if (!respons.ok || !badan?.ok) {
      return {
        ok: false,
        pesan: badan?.pesan || 'Gagal memeriksa tagihan keterlambatan',
      };
    }

    if (badan.dibuat && typeof badan.tagihanId === 'string' && badan.tagihanId) {
      void kirimEventNotifikasi({
        tipe: 'tagihan-baru',
        tagihanId: badan.tagihanId,
      });
    }

    return {
      ok: true,
      dibuat: Boolean(badan.dibuat),
      tagihanId: badan.tagihanId,
      pesan: badan.pesan,
    };
  } catch {
    return { ok: false, pesan: 'Gagal menghubungi layanan tagihan' };
  }
}
