import { useCallback, useEffect, useState } from 'react';

import { db } from '@/lib/firebase';
import {
  buatKelasAslab,
  buatKelasMassalAslab,
  dengarkanKelasAslab,
  dengarkanMataKuliahById,
  hapusKelasAslab,
  ubahKelasAslab,
  type HasilAksi,
  type KelasAslab,
  type MataKuliahInfo,
} from '@/lib/kelas';
import type { Laboratorium } from '@/lib/laboratorium';
import type { BarisReviewBulk, PayloadBulkKelas } from '@/lib/validasi';

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type StateKelas = {
  kunci: string;
  daftarKelas: KelasAslab[];
  status: StatusMuat;
  pesanGalat?: string;
};

type StateMatkul = {
  kunci: string;
  mataKuliah: MataKuliahInfo | null;
  pesanGalat?: string;
};

export function useKelasAslab(aslabId?: string, mataKuliahId?: string) {
  const [kunciMuat, setKunciMuat] = useState(0);
  const [stateKelas, setStateKelas] = useState<StateKelas | null>(null);
  const [stateMatkul, setStateMatkul] = useState<StateMatkul | null>(null);

  const kunciAktif = `${aslabId ?? ''}:${mataKuliahId ?? ''}:${kunciMuat}`;

  const cobaLagi = useCallback(() => {
    setKunciMuat((nilai) => nilai + 1);
  }, []);

  useEffect(() => {
    if (!aslabId || !mataKuliahId) {
      return;
    }

    const berhentiMatkul = dengarkanMataKuliahById(
      db,
      mataKuliahId,
      (hasil) => {
        if (hasil.ok) {
          setStateMatkul({
            kunci: kunciAktif,
            mataKuliah: hasil.data,
          });
          return;
        }
        setStateMatkul({
          kunci: kunciAktif,
          mataKuliah: null,
          pesanGalat: hasil.pesan,
        });
      },
    );

    const berhentiKelas = dengarkanKelasAslab(
      db,
      aslabId,
      mataKuliahId,
      (hasil) => {
        if (hasil.ok) {
          setStateKelas({
            kunci: kunciAktif,
            daftarKelas: hasil.data,
            status: 'siap',
          });
          return;
        }
        setStateKelas({
          kunci: kunciAktif,
          daftarKelas: [],
          status: 'gagal',
          pesanGalat: hasil.pesan,
        });
      },
    );

    return () => {
      berhentiMatkul();
      berhentiKelas();
    };
  }, [aslabId, kunciAktif, mataKuliahId]);

  const mataKuliah =
    stateMatkul && stateMatkul.kunci === kunciAktif
      ? stateMatkul.mataKuliah
      : null;

  const buatKelasTunggal = useCallback(
    async ({
      namaKelas,
      labId,
      labNama,
    }: {
      namaKelas: string;
      labId: string;
      labNama: string;
    }): Promise<HasilAksi> => {
      if (!aslabId || !mataKuliahId || !mataKuliah) {
        return {
          ok: false,
          pesan: 'Data mata kuliah Aslab belum tersedia.',
        };
      }

      return buatKelasAslab({
        db,
        aslabId,
        mataKuliahId,
        namaMataKuliah: mataKuliah.nama,
        namaKelas,
        labId,
        labNama,
      });
    },
    [aslabId, mataKuliah, mataKuliahId],
  );

  const editKelas = useCallback(
    async ({
      kelasId,
      namaKelas,
      labId,
      labNama,
    }: {
      kelasId: string;
      namaKelas: string;
      labId: string;
      labNama: string;
    }): Promise<HasilAksi> => {
      if (!aslabId || !mataKuliahId || !mataKuliah) {
        return {
          ok: false,
          pesan: 'Data mata kuliah Aslab belum tersedia.',
        };
      }

      return ubahKelasAslab({
        db,
        aslabId,
        mataKuliahId,
        kelasId,
        namaMataKuliah: mataKuliah.nama,
        namaKelas,
        labId,
        labNama,
      });
    },
    [aslabId, mataKuliah, mataKuliahId],
  );

  const hapusKelas = useCallback(
    async (kelasId: string): Promise<HasilAksi> => {
      if (!aslabId || !mataKuliahId) {
        return {
          ok: false,
          pesan: 'Data akun Aslab belum tersedia.',
        };
      }

      return hapusKelasAslab({ db, kelasId });
    },
    [aslabId, mataKuliahId],
  );

  const simpanBulkKelas = useCallback(
    async (
      barisDiterima: BarisReviewBulk<PayloadBulkKelas>[],
      daftarLab: Laboratorium[],
    ): Promise<HasilAksi> => {
      if (!aslabId || !mataKuliahId || !mataKuliah) {
        return {
          ok: false,
          pesan: 'Data mata kuliah Aslab belum tersedia.',
        };
      }

      return buatKelasMassalAslab({
        db,
        aslabId,
        mataKuliahId,
        namaMataKuliah: mataKuliah.nama,
        barisDiterima,
        daftarLab,
      });
    },
    [aslabId, mataKuliah, mataKuliahId],
  );

  if (!aslabId || !mataKuliahId) {
    return {
      daftarKelas: [] as KelasAslab[],
      mataKuliah: null as MataKuliahInfo | null,
      status: 'siap' as StatusMuat,
      pesanGalat: undefined as string | undefined,
      cobaLagi,
      buatKelasTunggal,
      editKelas,
      hapusKelas,
      simpanBulkKelas,
    };
  }

  const kelasSaatIni =
    stateKelas && stateKelas.kunci === kunciAktif ? stateKelas : null;
  const pesanGalatMatkul =
    stateMatkul && stateMatkul.kunci === kunciAktif
      ? stateMatkul.pesanGalat
      : undefined;

  return {
    daftarKelas: kelasSaatIni?.daftarKelas ?? [],
    mataKuliah,
    status: kelasSaatIni?.status ?? ('memuat' as StatusMuat),
    pesanGalat: kelasSaatIni?.pesanGalat ?? pesanGalatMatkul,
    cobaLagi,
    buatKelasTunggal,
    editKelas,
    hapusKelas,
    simpanBulkKelas,
  };
}
