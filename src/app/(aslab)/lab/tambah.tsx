import { useRouter, type Href } from 'expo-router';

import { TambahLaboratoriumScreen } from '@/features/aslab/lab/tambah-laboratorium-screen';
import { berandaUntuk } from '@/features/auth/beranda';
import { db } from '@/lib/firebase';
import { buatLaboratorium } from '@/lib/laboratorium';
import { useSession } from '@/store/session-store';

export default function TambahLaboratoriumRoute() {
  const { user } = useSession();
  const router = useRouter();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <TambahLaboratoriumScreen
      onSimpan={(input) => buatLaboratorium(db, input)}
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
      onBeranda={() => router.replace(berandaUntuk(user.peran))}
    />
  );
}
