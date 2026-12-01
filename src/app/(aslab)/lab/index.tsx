import { useRouter, type Href } from 'expo-router';

import { LabAslabScreen } from '@/features/aslab/lab-aslab-screen';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { useSession } from '@/store/session-store';

export default function LabAslabRoute() {
  const { user } = useSession();
  const router = useRouter();
  const { data, status, pesanGalat, cobaLagi } = useDaftarLaboratorium(
    user?.mataKuliahId,
  );

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <LabAslabScreen
      daftarLab={data}
      status={status}
      pesanGalat={pesanGalat}
      onCobaLagi={cobaLagi}
      onTambahLab={() => router.push('/(aslab)/lab/tambah' as Href)}
      onBukaDetail={(labId) =>
        router.push({
          pathname: '/(aslab)/lab/[labId]',
          params: { labId },
        } as never)
      }
    />
  );
}
