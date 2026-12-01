import { useCallback, useEffect, useMemo, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  dengarkanKeuanganAslab,
  type ItemKeuanganAslab,
} from '@/lib/laboratorium';

import { useDaftarLaboratorium } from './lab/use-laboratorium';
import { useKelasAslab } from './use-kelas-aslab';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StateKeuangan = {
  kunci: string;
  daftarKeuangan: ItemKeuanganAslab[];
  status: StatusMuat;
  pesanGalat?: string;
};

/**
 * Menggabungkan listener real-time tagihan denda dengan metadata ruang lab dan kelas
 * milik Aslab untuk tab Keuangan dan kartu ringkasan Dashboard.
 */
export function useKeuanganAslab(aslabId?: string, mataKuliahId?: string) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [stateKeuangan, setStateKeuangan] = useState<StateKeuangan | null>(
    null,
  );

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

  const kunciReferensi = useMemo(() => {
    const labKunci = daftarLab.map((item) => `${item.id}:${item.name}`).join('|');
    const kelasKunci = daftarKelas
      .map((item) => `${item.id}:${item.nama}:${item.labId}`)
      .join('|');
    return `${mataKuliahId ?? ''}:${labKunci}:${kelasKunci}:${kunciMuat}`;
  }, [daftarKelas, daftarLab, kunciMuat, mataKuliahId]);

  const cobaLagi = useCallback(() => {
    cobaLagiLab();
    cobaLagiKelas();
    setKunciMuat((nilai) => nilai + 1);
  }, [cobaLagiKelas, cobaLagiLab]);

  useEffect(() => {
    if (statusLab !== 'siap' || statusKelas !== 'siap') {
      return;
    }

    const berhenti = dengarkanKeuanganAslab(
      db,
      { mataKuliahId, daftarLab, daftarKelas },
      (hasil) => {
        if (hasil.ok) {
          setStateKeuangan({
            kunci: kunciReferensi,
            daftarKeuangan: hasil.data,
            status: 'siap',
          });
          return;
        }

        setStateKeuangan({
          kunci: kunciReferensi,
          daftarKeuangan: [],
          status: 'gagal',
          pesanGalat: hasil.pesan,
        });
      },
    );

    return berhenti;
  }, [daftarKelas, daftarLab, kunciReferensi, mataKuliahId, statusKelas, statusLab]);

  const cocok =
    stateKeuangan && stateKeuangan.kunci === kunciReferensi
      ? stateKeuangan
      : null;

  let status: StatusMuat = 'memuat';
  let pesanGalat: string | undefined;

  if (statusLab === 'gagal' || statusKelas === 'gagal') {
    status = 'gagal';
    pesanGalat = pesanGalatLab ?? pesanGalatKelas;
  } else if (statusLab === 'siap' && statusKelas === 'siap' && cocok) {
    status = cocok.status;
    pesanGalat = cocok.pesanGalat;
  }

  return {
    daftarKeuangan: cocok?.daftarKeuangan ?? [],
    mataKuliah,
    status,
    pesanGalat,
    cobaLagi,
  };
}
