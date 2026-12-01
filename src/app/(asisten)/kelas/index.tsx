
import { router } from 'expo-router';

import { MenuProfilAsisten } from '@/features/asisten/menu-profil-asisten';
import { KelasAsistenScreen } from '@/features/asisten/kelas-screen';
import { useKelasAsisten } from '@/features/asisten/use-kelas-asisten';
import { db } from '@/lib/firebase';
import { useSession } from '@/store/session-store';

export default function KelasAsistenRoute() {
  const { user } = useSession();
  const asistenId = user?.peran === 'asprak' ? user.id : undefined;
  const hasil = useKelasAsisten(db, asistenId);

  return (
    <KelasAsistenScreen
      kelas={hasil.kelas}
      status={hasil.status}
      pesanGalat={hasil.pesanGalat}
      profil={user ? <MenuProfilAsisten /> : undefined}
      onKelolaSesi={(item) => {
        router.push({
          pathname: '/(asisten)/kelas/[id]',
          params: { id: item.id },
        });
      }}
    />
  );
}
