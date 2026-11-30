// Hook daftar tagihan denda untuk Praktikan (DVN-11, DVN-12).
//
// Membungkus listener Firestore supaya layar tetap presentational: layar
// menerima props, hook yang memegang langganan dan state.

import { useEffect, useState } from 'react';
import type { Firestore } from 'firebase/firestore';

import { db as dbBawaan } from '@/lib/firebase';
import { dengarkanTagihanPraktikan } from '@/lib/tagihan-query';
import type { Tagihan } from '@/lib/tagihan';

export type StatusMuat = 'memuat' | 'siap' | 'kosong' | 'gagal';

export type HasilTagihanPraktikan = {
  tagihan: Tagihan[];
  status: StatusMuat;
  pesanGalat?: string;
};

const MEMUAT: HasilTagihanPraktikan = { tagihan: [], status: 'memuat' };

/**
 * Mendengarkan tagihan milik satu praktikan.
 *
 * Butuh Security Rules yang mengizinkan praktikan membaca tagihannya sendiri.
 * Sampai aturan itu dibuka, listener menerima `permission-denied` dan status
 * menjadi `gagal` — bukan `memuat` selamanya, supaya layar tidak menampilkan
 * loading palsu (NFR-S4-03).
 *
 * Hasil disimpan bersama `id` pemiliknya dan dibandingkan saat render, bukan
 * direset lewat `setState` di dalam efek: reset begitu menimpa data lama dengan
 * state kosong setiap kali efek berjalan dan melanggar
 * `react-hooks/set-state-in-effect`.
 */
export function useTagihanPraktikan(
  db: Firestore = dbBawaan,
  praktikanId?: string,
): HasilTagihanPraktikan {
  const [tersimpan, setTersimpan] = useState<{
    id?: string;
    hasil: HasilTagihanPraktikan;
  }>({ hasil: MEMUAT });

  useEffect(() => {
    if (!praktikanId) return;

    const lepas = dengarkanTagihanPraktikan(db, praktikanId, (data) => {
      if (!data.ok) {
        setTersimpan({
          id: praktikanId,
          hasil: { tagihan: [], status: 'gagal', pesanGalat: data.pesan },
        });
        return;
      }

      setTersimpan({
        id: praktikanId,
        hasil: {
          tagihan: data.data,
          status: data.data.length === 0 ? 'kosong' : 'siap',
        },
      });
    });

    return lepas;
  }, [db, praktikanId]);

  // Data milik pengguna lain atau belum ada = masih memuat.
  if (tersimpan.id !== praktikanId) return MEMUAT;

  return tersimpan.hasil;
}
