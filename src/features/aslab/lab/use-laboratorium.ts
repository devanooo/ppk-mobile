import { useCallback, useEffect, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  dengarkanKonfigurasiLabById,
  dengarkanLaboratorium,
  dengarkanRuangLabAslab,
  type Laboratorium,
} from '@/lib/laboratorium';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

export function useDaftarLaboratorium(mataKuliahId?: string) {
  const [data, setData] = useState<Laboratorium[]>([]);
  const [status, setStatus] = useState<StatusMuat>('memuat');
  const [pesanGalat, setPesanGalat] = useState<string | undefined>();
  const [kunciMuat, setKunciMuat] = useState(0);

  const cobaLagi = useCallback(() => {
    setStatus('memuat');
    setPesanGalat(undefined);
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    const berhenti = mataKuliahId
      ? dengarkanRuangLabAslab(
          db,
          mataKuliahId,
          (daftar) => {
            setData(daftar);
            setStatus('siap');
          },
          (pesan) => {
            setPesanGalat(pesan);
            setStatus('gagal');
          },
        )
      : dengarkanLaboratorium(
          db,
          (daftar) => {
            setData(daftar);
            setStatus('siap');
          },
          (pesan) => {
            setPesanGalat(pesan);
            setStatus('gagal');
          },
        );

    return () => berhenti();
  }, [kunciMuat, mataKuliahId]);

  return { data, status, pesanGalat, cobaLagi };
}

type HasilDetailTersimpan = {
  kunci: string;
  lab: Laboratorium | null;
  status: 'siap' | 'gagal';
  pesanGalat?: string;
};

export function useDetailLaboratorium(labId: string) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [tersimpan, setTersimpan] = useState<HasilDetailTersimpan | null>(null);

  const kunciAktif = `${labId}:${kunciMuat}`;

  const cobaLagi = useCallback(() => {
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    if (!labId) {
      return;
    }

    const berhenti = dengarkanKonfigurasiLabById(
      db,
      labId,
      (hasil) => {
        setTersimpan({
          kunci: kunciAktif,
          lab: hasil,
          status: 'siap',
        });
      },
      (pesan) => {
        setTersimpan({
          kunci: kunciAktif,
          lab: null,
          status: 'gagal',
          pesanGalat: pesan,
        });
      },
    );

    return () => berhenti();
  }, [kunciAktif, labId]);

  if (!labId) {
    return {
      lab: null,
      status: 'siap' as StatusMuat,
      pesanGalat: undefined,
      cobaLagi,
    };
  }

  if (!tersimpan || tersimpan.kunci !== kunciAktif) {
    return {
      lab: null,
      status: 'memuat' as StatusMuat,
      pesanGalat: undefined,
      cobaLagi,
    };
  }

  return {
    lab: tersimpan.lab,
    status: tersimpan.status as StatusMuat,
    pesanGalat: tersimpan.pesanGalat,
    cobaLagi,
  };
}
