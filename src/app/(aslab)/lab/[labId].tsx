import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { DetailLaboratoriumScreen } from '@/features/aslab/lab/detail-laboratorium-screen';
import {
  useDaftarLaboratorium,
  useDetailLaboratorium,
} from '@/features/aslab/lab/use-laboratorium';
import { db } from '@/lib/firebase';
import {
  hapusLaboratoriumJikaBelumDipakai,
  perbaruiLaboratorium,
  ubahStatusLaboratorium,
} from '@/lib/laboratorium';
import { useSession } from '@/store/session-store';

export default function DetailLaboratoriumRoute() {
  const { user } = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ labId?: string; pesan?: string }>();

  const labId = Array.isArray(params.labId)
    ? (params.labId[0] ?? '')
    : (params.labId ?? '');
  const pesanAwal = Array.isArray(params.pesan)
    ? params.pesan[0]
    : params.pesan;

  const { lab, status, pesanGalat, cobaLagi } = useDetailLaboratorium(labId);
  const { data: daftarLab } = useDaftarLaboratorium();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  function kembaliKeDaftar() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(aslab)/lab' as Href);
  }

  return (
    <DetailLaboratoriumScreen
      lab={lab}
      daftarLabReferensi={daftarLab}
      status={status}
      pesanGalat={pesanGalat}
      pesanAwal={pesanAwal}
      onCobaLagi={cobaLagi}
      onSimpan={(input) => perbaruiLaboratorium(db, labId, input)}
      onUbahStatus={(isActive) =>
        ubahStatusLaboratorium(db, labId, isActive)
      }
      onHapus={() =>
        hapusLaboratoriumJikaBelumDipakai(db, labId, {
          aslabId: user.id,
          mataKuliahId: user.mataKuliahId,
        })
      }
      onBerhasilHapus={() => router.replace('/(aslab)/lab' as Href)}
      onKembali={kembaliKeDaftar}
    />
  );
}
