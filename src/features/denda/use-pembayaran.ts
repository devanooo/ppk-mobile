// Hook riwayat transaksi pembayaran untuk Praktikan (DVN-12, DVN-13, DVN-26).
//
// Membungkus listener Firestore supaya layar tetap presentational: layar
// menerima props, hook yang memegang langganan dan state.

import { useEffect, useState } from 'react';
import type { Firestore } from 'firebase/firestore';

import { db as dbBawaan } from '@/lib/firebase';
import {
  dengarkanPembayaranPraktikan,
  type Pembayaran,
} from '@/lib/pembayaran-query';

import type { StatusMuat } from './use-tagihan';

export type HasilPembayaranPraktikan = {
  pembayaran: Pembayaran[];
  status: StatusMuat;
  pesanGalat?: string;
};

const MEMUAT: HasilPembayaranPraktikan = { pembayaran: [], status: 'memuat' };

/**
 * Mendengarkan riwayat pembayaran milik satu praktikan dari Firestore.
 * Data bertahan saat aplikasi ditutup dan dibuka ulang (DVN-13).
 */
export function usePembayaranPraktikan(
  db: Firestore = dbBawaan,
  praktikanId?: string,
): HasilPembayaranPraktikan {
  const [tersimpan, setTersimpan] = useState<{
    id?: string;
    hasil: HasilPembayaranPraktikan;
  }>({ hasil: MEMUAT });

  useEffect(() => {
    if (!praktikanId) return;

    const lepas = dengarkanPembayaranPraktikan(db, praktikanId, (data) => {
      if (!data.ok) {
        setTersimpan({
          id: praktikanId,
          hasil: { pembayaran: [], status: 'gagal', pesanGalat: data.pesan },
        });
        return;
      }

      setTersimpan({
        id: praktikanId,
        hasil: {
          pembayaran: data.data,
          status: data.data.length === 0 ? 'kosong' : 'siap',
        },
      });
    });

    return lepas;
  }, [db, praktikanId]);

  if (tersimpan.id !== praktikanId) return MEMUAT;

  return tersimpan.hasil;
}
