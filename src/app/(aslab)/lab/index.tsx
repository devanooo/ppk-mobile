import { useRouter, type Href } from 'expo-router';

import { LabAslabScreen } from '@/features/aslab/lab-aslab-screen';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { useKelasAslab } from '@/features/aslab/use-kelas-aslab';
import { useSession } from '@/store/session-store';

export default function LabAslabRoute() {
  const { user } = useSession();
  const router = useRouter();
  const { data, status, pesanGalat, cobaLagi } = useDaftarLaboratorium(
    user?.mataKuliahId,
  );
  const {
    daftarKelas,
    mataKuliah,
    status: statusKelas,
    pesanGalat: pesanGalatKelas,
    cobaLagi: cobaLagiKelas,
    buatKelasTunggal,
    editKelas,
    hapusKelas,
    simpanBulkKelas,
  } = useKelasAslab(user?.id, user?.mataKuliahId);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <LabAslabScreen
      daftarKelas={daftarKelas}
      daftarLab={data}
      mataKuliah={mataKuliah}
      onBukaDetail={(labId) =>
        router.push({
          pathname: '/(aslab)/lab/[labId]',
          params: { labId },
        } as never)
      }
      onCobaLagi={cobaLagi}
      onCobaLagiKelas={cobaLagiKelas}
      onEditKelas={editKelas}
      onHapusKelas={hapusKelas}
      onKelolaSesi={(kelasId) =>
        router.push({
          pathname: '/(aslab)/lab/kelas/[kelasId]',
          params: { kelasId },
        } as never)
      }
      onSimpanBulkKelas={(baris) => simpanBulkKelas(baris, data)}
      onTambahKelasTunggal={buatKelasTunggal}
      onTambahLab={() => router.push('/(aslab)/lab/tambah' as Href)}
      pesanGalat={pesanGalat}
      pesanGalatKelas={pesanGalatKelas}
      status={status}
      statusKelas={statusKelas}
    />
  );
}
