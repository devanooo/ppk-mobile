import { useCallback, useEffect, useMemo, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  ambilDaftarAkunPraktikan,
  ambilProfilPesertaKelas,
  hapusPesertaKelasAslab,
  pindahkanPraktikanAntarKelas,
  tambahPesertaByNim,
  tambahPesertaMassalByNim,
  type HasilAksi,
  type KelasAslab,
  type ProfilAnggotaKelas,
} from '@/lib/kelas';
import type { BarisReviewBulk, PayloadBulkPraktikan } from '@/lib/validasi';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StatePeserta = {
  kunci: string;
  daftarPeserta: ProfilAnggotaKelas[];
  status: StatusMuat;
  pesanGalat?: string;
};

type StateMasterPraktikan = {
  kunci: number;
  daftar: ProfilAnggotaKelas[];
  pesanGalat?: string;
};

export function usePesertaKelasAslab(
  kelasId?: string,
  pesertaIds: string[] = [],
) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [statePeserta, setStatePeserta] = useState<StatePeserta | null>(null);
  const [stateMaster, setStateMaster] = useState<StateMasterPraktikan | null>(
    null,
  );

  const gabunganIds = useMemo(() => pesertaIds.join(','), [pesertaIds]);
  const kunciAktif = `${kelasId ?? ''}:${gabunganIds}:${kunciMuat}`;

  const muatUlang = useCallback(() => {
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    let dibatalkan = false;

    void ambilDaftarAkunPraktikan(db).then((hasil) => {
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
    if (!kelasId) {
      return;
    }

    let dibatalkan = false;
    const daftarUid = gabunganIds ? gabunganIds.split(',').filter(Boolean) : [];

    void ambilProfilPesertaKelas(db, daftarUid).then((hasil) => {
      if (dibatalkan) return;

      if (hasil.ok) {
        setStatePeserta({
          kunci: kunciAktif,
          daftarPeserta: hasil.data,
          status: 'siap',
        });
        return;
      }

      setStatePeserta({
        kunci: kunciAktif,
        daftarPeserta: [],
        status: 'gagal',
        pesanGalat: hasil.pesan,
      });
    });

    return () => {
      dibatalkan = true;
    };
  }, [gabunganIds, kelasId, kunciAktif]);

  const stateCocok =
    statePeserta && statePeserta.kunci === kunciAktif ? statePeserta : null;
  const masterCocok =
    stateMaster && stateMaster.kunci === kunciMuat ? stateMaster : null;

  const tambahTunggal = useCallback(
    async (targetKelasId: string, nim: string): Promise<HasilAksi> =>
      tambahPesertaByNim({ db, kelasId: targetKelasId, nim }),
    [],
  );

  const hapusPeserta = useCallback(
    async (targetKelasId: string, praktikanUid: string): Promise<HasilAksi> =>
      hapusPesertaKelasAslab({
        db,
        kelasId: targetKelasId,
        praktikanUid,
      }),
    [],
  );

  const simpanBulk = useCallback(
    async (
      barisDiterima: BarisReviewBulk<PayloadBulkPraktikan>[],
      daftarKelas: KelasAslab[],
    ): Promise<HasilAksi> =>
      tambahPesertaMassalByNim({
        db,
        barisDiterima,
        daftarKelas,
      }),
    [],
  );

  const pindahkanPraktikan = useCallback(
    async (
      dariKelasId: string,
      keKelasId: string,
      praktikanUid: string,
    ): Promise<HasilAksi> =>
      pindahkanPraktikanAntarKelas({
        db,
        dariKelasId,
        keKelasId,
        praktikanUid,
      }),
    [],
  );

  if (!kelasId) {
    return {
      daftarMasterPraktikan: masterCocok?.daftar ?? [],
      daftarPeserta: [] as ProfilAnggotaKelas[],
      status: 'siap' as StatusMuat,
      pesanGalat: masterCocok?.pesanGalat,
      muatUlang,
      tambahTunggal,
      hapusPeserta,
      simpanBulk,
      pindahkanPraktikan,
    };
  }

  return {
    daftarMasterPraktikan: masterCocok?.daftar ?? [],
    daftarPeserta: stateCocok?.daftarPeserta ?? [],
    status: stateCocok?.status ?? ('memuat' as StatusMuat),
    pesanGalat: stateCocok?.pesanGalat ?? masterCocok?.pesanGalat,
    muatUlang,
    tambahTunggal,
    hapusPeserta,
    simpanBulk,
    pindahkanPraktikan,
  };
}
