import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

import { DetailSesiAslabScreen } from '@/features/aslab/detail-sesi-aslab-screen';
import { useMonitoringAslab } from '@/features/aslab/use-monitoring-aslab';
import { usePesertaKelasAslab } from '@/features/aslab/use-peserta-kelas-aslab';
import { db } from '@/lib/firebase';
import {
  dengarkanPresensiSesi,
  type PresensiDetail,
} from '@/lib/presensi';
import { useSession } from '@/store/session-store';

type StatePresensi = {
  sesiId: string;
  data: PresensiDetail[];
  status: 'siap' | 'gagal';
  pesanGalat?: string;
};

export default function DetailSesiAslabRoute() {
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ sesiId?: string; from?: string }>();
  const sesiId = Array.isArray(params.sesiId)
    ? (params.sesiId[0] ?? '')
    : (params.sesiId ?? '');
  const asalHalaman = Array.isArray(params.from) ? params.from[0] : params.from;

  const {
    daftarKelas,
    daftarSesi,
    status: statusSesi,
    pesanGalat: pesanGalatSesi,
    cobaLagi: cobaLagiSesi,
  } = useMonitoringAslab(user?.id, user?.mataKuliahId);

  const sesiTerpilih = daftarSesi.find((item) => item.id === sesiId);
  const kelasSesi = daftarKelas.find(
    (item) => item.id === sesiTerpilih?.kelasId,
  );

  const {
    daftarPeserta,
    status: statusPeserta,
    pesanGalat: pesanGalatPeserta,
    muatUlang: cobaLagiPeserta,
  } = usePesertaKelasAslab(kelasSesi?.id, kelasSesi?.pesertaIds);

  const [statePresensi, setStatePresensi] = useState<StatePresensi | null>(
    null,
  );

  useEffect(() => {
    if (!sesiId || !sesiTerpilih) return;

    const berhenti = dengarkanPresensiSesi(db, sesiId, (hasil) => {
      if (hasil.ok) {
        setStatePresensi({
          sesiId,
          data: hasil.data,
          status: 'siap',
        });
        return;
      }
      setStatePresensi({
        sesiId,
        data: [],
        status: 'gagal',
        pesanGalat: hasil.pesan,
      });
    });

    return berhenti;
  }, [sesiId, sesiTerpilih]);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  const presensiCocok =
    statePresensi && statePresensi.sesiId === sesiId ? statePresensi : null;

  function kembali() {
    if (asalHalaman === 'dashboard') {
      router.replace('/(aslab)/dashboard' as Href);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(aslab)/monitoring' as Href);
  }

  return (
    <DetailSesiAslabScreen
      daftarPeserta={daftarPeserta}
      daftarPresensi={presensiCocok?.data ?? []}
      onCobaLagiPeserta={cobaLagiPeserta}
      onCobaLagiSesi={cobaLagiSesi}
      onKembali={kembali}
      pesanGalatPeserta={pesanGalatPeserta}
      pesanGalatPresensi={presensiCocok?.pesanGalat}
      pesanGalatSesi={pesanGalatSesi}
      sesi={sesiTerpilih}
      statusPeserta={statusPeserta}
      statusPresensi={
        !sesiTerpilih
          ? 'siap'
          : (presensiCocok?.status ?? 'memuat')
      }
      statusSesi={statusSesi}
    />
  );
}
