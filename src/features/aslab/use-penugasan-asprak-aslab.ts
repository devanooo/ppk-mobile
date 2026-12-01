import { useCallback, useEffect, useMemo, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  ambilDaftarAkunAsprak,
  cabutAsprakKelas,
  dengarkanPenugasanAsprakDaftarKelas,
  pindahkanAsprakAntarKelas,
  tugaskanAsprakKelas,
  tugaskanAsprakMassal,
  type HasilAksi,
  type KelasAslab,
  type PenugasanAsprakKelas,
  type ProfilAnggotaKelas,
} from '@/lib/kelas';
import type { BarisReviewBulk, PayloadBulkAsprak } from '@/lib/validasi';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StatePenugasan = {
  kunci: string;
  penugasanByKelas: Record<string, PenugasanAsprakKelas[]>;
  status: StatusMuat;
  pesanGalat?: string;
};

type StateMasterAsprak = {
  kunci: number;
  daftar: ProfilAnggotaKelas[];
  pesanGalat?: string;
};

export function usePenugasanAsprakAslab(daftarKelas: KelasAslab[]) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [stateMaster, setStateMaster] = useState<StateMasterAsprak | null>(null);
  const [statePenugasan, setStatePenugasan] = useState<StatePenugasan | null>(
    null,
  );

  const gabunganKelasIds = useMemo(
    () => daftarKelas.map((item) => item.id).join(','),
    [daftarKelas],
  );
  const kunciAktif = `${gabunganKelasIds}:${kunciMuat}`;

  const muatUlang = useCallback(() => {
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    let dibatalkan = false;

    void ambilDaftarAkunAsprak(db).then((hasil) => {
      if (dibatalkan) return;
      if (hasil.ok) {
        setStateMaster({ kunci: kunciMuat, daftar: hasil.data });
        return;
      }
      setStateMaster({
        kunci: kunciMuat,
        daftar: [],
        pesanGalat: hasil.pesan,
      });
    });

    return () => {
      dibatalkan = true;
    };
  }, [kunciMuat]);

  useEffect(() => {
    const kelasIds = gabunganKelasIds
      ? gabunganKelasIds.split(',').filter(Boolean)
      : [];

    if (kelasIds.length === 0) {
      return;
    }

    const berhenti = dengarkanPenugasanAsprakDaftarKelas(
      db,
      kelasIds,
      (hasil) => {
        if (hasil.ok) {
          setStatePenugasan({
            kunci: kunciAktif,
            penugasanByKelas: hasil.data,
            status: 'siap',
          });
          return;
        }
        setStatePenugasan({
          kunci: kunciAktif,
          penugasanByKelas: {},
          status: 'gagal',
          pesanGalat: hasil.pesan,
        });
      },
    );

    return berhenti;
  }, [gabunganKelasIds, kunciAktif]);

  const masterCocok =
    stateMaster && stateMaster.kunci === kunciMuat ? stateMaster : null;
  const penugasanCocok =
    statePenugasan && statePenugasan.kunci === kunciAktif
      ? statePenugasan
      : null;

  const penugasanByKelas = useMemo(
    () => penugasanCocok?.penugasanByKelas ?? {},
    [penugasanCocok],
  );

  const tugaskanAsprak = useCallback(
    async (kelasId: string, asprakUid: string): Promise<HasilAksi> =>
      tugaskanAsprakKelas({ db, kelasId, asprakUid }),
    [],
  );

  const cabutAsprak = useCallback(
    async (kelasId: string, asprakUid: string): Promise<HasilAksi> =>
      cabutAsprakKelas({ db, kelasId, asprakUid }),
    [],
  );

  const simpanBulkAsprak = useCallback(
    async (
      baris: BarisReviewBulk<PayloadBulkAsprak>[],
    ): Promise<HasilAksi> =>
      tugaskanAsprakMassal({
        db,
        barisDiterima: baris,
        daftarKelas,
        penugasanByKelas,
      }),
    [daftarKelas, penugasanByKelas],
  );

  const pindahkanAsprak = useCallback(
    async (
      dariKelasId: string,
      keKelasId: string,
      asprakUid: string,
    ): Promise<HasilAksi> =>
      pindahkanAsprakAntarKelas({
        db,
        dariKelasId,
        keKelasId,
        asprakUid,
      }),
    [],
  );

  if (!gabunganKelasIds) {
    return {
      daftarMasterAsprak: masterCocok?.daftar ?? [],
      penugasanByKelas: {} as Record<string, PenugasanAsprakKelas[]>,
      status: 'siap' as StatusMuat,
      pesanGalat: masterCocok?.pesanGalat,
      muatUlang,
      tugaskanAsprak,
      cabutAsprak,
      simpanBulkAsprak,
      pindahkanAsprak,
    };
  }

  return {
    daftarMasterAsprak: masterCocok?.daftar ?? [],
    penugasanByKelas,
    status: penugasanCocok?.status ?? ('memuat' as StatusMuat),
    pesanGalat: penugasanCocok?.pesanGalat ?? masterCocok?.pesanGalat,
    muatUlang,
    tugaskanAsprak,
    cabutAsprak,
    simpanBulkAsprak,
    pindahkanAsprak,
  };
}
