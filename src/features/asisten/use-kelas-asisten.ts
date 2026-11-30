
import { useEffect, useState } from 'react';
import type { Firestore } from 'firebase/firestore';

import {
  dengarkanKelasAsisten,
  type Kelas,
} from '@/lib/kelas';

export type StatusMuatKelas = 'memuat' | 'siap' | 'gagal';

type HasilKelas = {
  kelas: Kelas[];
  status: StatusMuatKelas;
  pesanGalat?: string;
};

type StateKelas = {
  db: Firestore | null;
  asistenId: string | undefined;
  hasil: HasilKelas;
};

export function useKelasAsisten(
  db: Firestore | null,
  asistenId: string | undefined,
): HasilKelas {
  const [state, setState] = useState<StateKelas>({
    db: null,
    asistenId: undefined,
    hasil: {
      kelas: [],
      status: 'memuat',
    },
  });

  useEffect(() => {
    if (!db || !asistenId) return;

    let aktif = true;

    const berhentiDengar = dengarkanKelasAsisten(
      db,
      asistenId,
      (data) => {
        if (!aktif) return;

        setState({
          db,
          asistenId,
          hasil: data.ok
            ? {
                kelas: data.data,
                status: 'siap',
              }
            : {
                kelas: [],
                status: 'gagal',
                pesanGalat: data.pesan,
              },
        });
      },
    );

    return () => {
      aktif = false;
      berhentiDengar();
    };
  }, [db, asistenId]);

  if (!db || !asistenId) {
    return {
      kelas: [],
      status: 'gagal',
      pesanGalat: 'Data kelas belum tersedia',
    };
  }

  if (state.db !== db || state.asistenId !== asistenId) {
    return {
      kelas: [],
      status: 'memuat',
    };
  }

  return state.hasil;
}
