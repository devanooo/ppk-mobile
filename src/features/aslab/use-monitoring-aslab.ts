import { useCallback, useEffect, useMemo, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  dengarkanSesiKelasAslab,
  hitungPraktikanUnik,
  type SesiMonitoringAslab,
} from '@/lib/laboratorium';

import { useDaftarLaboratorium } from './lab/use-laboratorium';
import { useKelasAslab } from './use-kelas-aslab';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StateSesi = {
  kunci: string;
  daftarSesi: SesiMonitoringAslab[];
  status: StatusMuat;
  pesanGalat?: string;
};

/**
 * Menggabungkan listener real-time ruang lab, kelas, dan sesi milik Aslab
 * untuk tab Dashboard dan Monitoring.
 */
export function useMonitoringAslab(aslabId?: string, mataKuliahId?: string) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [stateSesi, setStateSesi] = useState<StateSesi | null>(null);

  const {
    data: daftarLab,
    status: statusLab,
    pesanGalat: pesanGalatLab,
    cobaLagi: cobaLagiLab,
  } = useDaftarLaboratorium(mataKuliahId);

  const {
    daftarKelas,
    mataKuliah,
    status: statusKelas,
    pesanGalat: pesanGalatKelas,
    cobaLagi: cobaLagiKelas,
  } = useKelasAslab(aslabId, mataKuliahId);

  const gabunganKelasKunci = useMemo(
    () =>
      daftarKelas
        .map((k) => `${k.id}:${k.pesertaIds.length}:${k.labId}`)
        .join('|'),
    [daftarKelas],
  );
  const kunciAktif = `${aslabId ?? ''}:${mataKuliahId ?? ''}:${gabunganKelasKunci}:${kunciMuat}`;

  const cobaLagi = useCallback(() => {
    cobaLagiLab();
    cobaLagiKelas();
    setKunciMuat((nilai) => nilai + 1);
  }, [cobaLagiKelas, cobaLagiLab]);

  useEffect(() => {
    if (statusKelas !== 'siap') {
      return;
    }

    const berhenti = dengarkanSesiKelasAslab(db, daftarKelas, (hasil) => {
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

    return berhenti;
  }, [daftarKelas, kunciAktif, statusKelas]);

  const sesiCocok =
    stateSesi && stateSesi.kunci === kunciAktif ? stateSesi : null;

  const totalPraktikanUnik = useMemo(
    () => hitungPraktikanUnik(daftarKelas),
    [daftarKelas],
  );

  const totalLabAktif = useMemo(
    () => daftarLab.filter((item) => item.isActive).length,
    [daftarLab],
  );

  let status: StatusMuat = 'memuat';
  let pesanGalat: string | undefined;

  if (statusLab === 'gagal' || statusKelas === 'gagal') {
    status = 'gagal';
    pesanGalat = pesanGalatLab ?? pesanGalatKelas;
  } else if (statusLab === 'siap' && statusKelas === 'siap') {
    if (daftarKelas.length === 0) {
      status = 'siap';
    } else if (sesiCocok) {
      status = sesiCocok.status;
      pesanGalat = sesiCocok.pesanGalat;
    }
  }

  return {
    daftarLab,
    daftarKelas,
    daftarSesi: sesiCocok?.daftarSesi ?? [],
    mataKuliah,
    totalLab: daftarLab.length,
    totalLabAktif,
    totalKelas: daftarKelas.length,
    totalPraktikanUnik,
    status,
    pesanGalat,
    cobaLagi,
  };
}
