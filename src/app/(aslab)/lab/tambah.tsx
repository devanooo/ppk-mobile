import { useRouter, type Href } from 'expo-router';

import { TambahLaboratoriumScreen } from '@/features/aslab/lab/tambah-laboratorium-screen';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { db } from '@/lib/firebase';
import { buatLaboratorium } from '@/lib/laboratorium';
import { useSession } from '@/store/session-store';

export default function TambahLaboratoriumRoute() {
  const { user } = useSession();
  const router = useRouter();
  const { data: daftarLab } = useDaftarLaboratorium();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <TambahLaboratoriumScreen
      daftarLabReferensi={daftarLab}
      onSimpan={(input) =>
        buatLaboratorium(db, input, {
          aslabId: user.id,
          mataKuliahId: user.mataKuliahId,
        })
      }
      onBerhasil={(pesan, id) => {
        if (id) {
          router.replace({
            pathname: '/(aslab)/lab/[labId]',
            params: { labId: id, pesan },
          } as never);
          return;
        }

        router.replace('/(aslab)/lab' as Href);
      }}
      onKembali={() => router.back()}
    />
  );
}
