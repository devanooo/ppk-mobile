
import { useEffect, useMemo, useState } from 'react';
import type { Firestore } from 'firebase/firestore';

import { dengarkanKelasAsisten, type Kelas } from '@/lib/kelas';
import { dengarkanSesiAsisten, type SesiFirestore } from '@/lib/sesi';

export type SesiAsisten = SesiFirestore & {
  namaKelas: string;
  lab: string;
  pesertaIds: string[];
};

type StatusMuat = 'memuat' | 'siap' | 'gagal';

type HasilHook = {
  sesi: SesiAsisten[];
  status: StatusMuat;
  pesanGalat?: string;
};

type StateSesi = {
  db: Firestore | null;
  asistenId: string | undefined;
  daftarSesi: SesiFirestore[];
  daftarKelas: Kelas[];
  statusSesi: StatusMuat;
  statusKelas: StatusMuat;
  pesanGalat?: string;
};

export function useSesiAsisten(
  db: Firestore | null,
  asistenId: string | undefined,
): HasilHook {
  const [state, setState] = useState<StateSesi>({
    db: null,
    asistenId: undefined,
    daftarSesi: [],
    daftarKelas: [],
    statusSesi: 'memuat',
    statusKelas: 'memuat',
  });

  useEffect(() => {
    if (!db || !asistenId) return;

    let aktif = true;

    const berhentiDengarSesi = dengarkanSesiAsisten(
      db,
      asistenId,
      (hasil) => {
        if (!aktif) return;

        setState((sebelumnya) => ({
          ...(sebelumnya.db === db &&
          sebelumnya.asistenId === asistenId
            ? sebelumnya
            : {
                db,
                asistenId,
                daftarSesi: [],
                daftarKelas: [],
                statusSesi: 'memuat' as const,
                statusKelas: 'memuat' as const,
              }),
          ...(hasil.ok
            ? {
                daftarSesi: hasil.data,
                statusSesi: 'siap' as const,
              }
            : {
                statusSesi: 'gagal' as const,
                pesanGalat: hasil.pesan,
              }),
        }));
      },
    );

    const berhentiDengarKelas = dengarkanKelasAsisten(
      db,
      asistenId,
      (hasil) => {
        if (!aktif) return;

        setState((sebelumnya) => ({
          ...(sebelumnya.db === db &&
          sebelumnya.asistenId === asistenId
            ? sebelumnya
            : {
                db,
                asistenId,
                daftarSesi: [],
                daftarKelas: [],
                statusSesi: 'memuat' as const,
                statusKelas: 'memuat' as const,
              }),
          ...(hasil.ok
            ? {
                daftarKelas: hasil.data,
                statusKelas: 'siap' as const,
              }
            : {
                statusKelas: 'gagal' as const,
                pesanGalat: hasil.pesan,
              }),
        }));
      },
    );

    return () => {
      aktif = false;
      berhentiDengarSesi();
      berhentiDengarKelas();
    };
  }, [db, asistenId]);

  const stateSesuaiAkun =
    state.db === db && state.asistenId === asistenId;

  const sesi = useMemo(() => {
    if (!stateSesuaiAkun) return [];

    const kelasById = new Map(
      state.daftarKelas.map((kelas) => [kelas.id, kelas]),
    );

    return state.daftarSesi
      .map((item): SesiAsisten | null => {
        const kelas = kelasById.get(item.kelasId);

        if (!kelas) return null;

        return {
          ...item,
          namaKelas: kelas.nama,
          lab: item.labNama || kelas.lab,
          pesertaIds: kelas.pesertaIds,
        };
      })
      .filter((item): item is SesiAsisten => item !== null)
      .sort((a, b) =>
        `${a.tanggal}T${a.jamMulai}`.localeCompare(
          `${b.tanggal}T${b.jamMulai}`,
        ),
      );
  }, [
    stateSesuaiAkun,
    state.daftarKelas,
    state.daftarSesi,
  ]);

  if (!db || !asistenId) {
    return {
      sesi: [],
      status: 'gagal',
      pesanGalat: 'Data akun asisten belum tersedia.',
    };
  }

  if (!stateSesuaiAkun) {
    return {
      sesi: [],
      status: 'memuat',
    };
  }

  if (
    state.statusSesi === 'gagal' ||
    state.statusKelas === 'gagal'
  ) {
    return {
      sesi: [],
      status: 'gagal',
      pesanGalat: state.pesanGalat ?? 'Gagal memuat jadwal.',
    };
  }

  return {
    sesi,
    status:
      state.statusSesi === 'siap' && state.statusKelas === 'siap'
        ? 'siap'
        : 'memuat',
  };
}
