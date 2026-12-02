import { useCallback, useEffect, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  buatSesiAslab,
  dengarkanSesiKelasAslab,
  hapusSesiAslab,
  ubahSesiAslab,
  type HasilAksi,
} from '@/lib/kelas';
import type { DataLabSesi, SesiFirestore } from '@/lib/sesi';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StateSesi = {
  kunci: string;
  daftarSesi: SesiFirestore[];
  status: StatusMuat;
  pesanGalat?: string;
};

export function useSesiKelasAslab(kelasId?: string, aslabId?: string) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [stateSesi, setStateSesi] = useState<StateSesi | null>(null);

  const kunciAktif = `${kelasId ?? ''}:${kunciMuat}`;

  const cobaLagi = useCallback(() => {
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    if (!kelasId) {
      return;
    }

    const berhenti = dengarkanSesiKelasAslab(db, kelasId, (hasil) => {
      if (hasil.ok) {
        setStateSesi({
          kunci: kunciAktif,
          daftarSesi: hasil.data,
          status: 'siap',
        });
        return;
      }

      setStateSesi({
        kunci: kunciAktif,
        daftarSesi: [],
        status: 'gagal',
        pesanGalat: hasil.pesan,
      });
    });

    return () => berhenti();
  }, [kelasId, kunciAktif]);

  const buatSesi = useCallback(
    async (
      data: {
        asistenId: string;
        hari: string;
        tanggal: string;
        jamMulai: string;
        jamSelesai: string;
      } & DataLabSesi,
    ): Promise<HasilAksi> => {
      if (!kelasId) {
        return { ok: false, pesan: 'Kelas tidak ditemukan.' };
      }

      return buatSesiAslab({
        db,
        kelasId,
        aslabId,
        ...data,
      });
    },
    [aslabId, kelasId],
  );

  const editSesi = useCallback(
    async (
      sesiId: string,
      data: {
        hari: string;
        tanggal: string;
        jamMulai: string;
        jamSelesai: string;
      } & DataLabSesi,
    ): Promise<HasilAksi> => {
      return ubahSesiAslab({
        db,
        sesiId,
        aslabId,
        ...data,
      });
    },
    [aslabId],
  );

  const hapusSesi = useCallback(
    async (sesiId: string): Promise<HasilAksi> => {
      return hapusSesiAslab({ db, sesiId, aslabId });
    },
    [aslabId],
  );

  if (!kelasId) {
    return {
      daftarSesi: [] as SesiFirestore[],
      status: 'siap' as StatusMuat,
      pesanGalat: undefined as string | undefined,
      cobaLagi,
      buatSesi,
      editSesi,
      hapusSesi,
    };
  }

  const saatIni =
    stateSesi && stateSesi.kunci === kunciAktif ? stateSesi : null;

  return {
    daftarSesi: saatIni?.daftarSesi ?? [],
    status: saatIni?.status ?? ('memuat' as StatusMuat),
    pesanGalat: saatIni?.pesanGalat,
    cobaLagi,
    buatSesi,
    editSesi,
    hapusSesi,
  };
}
