
import { useLocalSearchParams, useRouter } from 'expo-router';

import { DetailSesiScreen } from '@/features/praktikan/detail-sesi-screen';
import { useDetailSesiPraktikan } from '@/features/praktikan/use-detail-sesi-praktikan';
import { MenuProfilPraktikan } from '@/features/praktikan/menu-profil';
import { db } from '@/lib/firebase';
import { useSession } from '@/store/session-store';

export default function DetailSesiPraktikanRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();

  const sesiId = Array.isArray(id) ? id[0] : id;

  const hasil = useDetailSesiPraktikan(
    db,
    sesiId ?? '',
    user?.id ?? '',
  );

  if (!user || !sesiId) return null;

  function kembali() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(praktikan)/jadwal');
  }

  function lihatPeta() {
    const labId = hasil.sesi?.labId;

    if (!labId) return;

    router.push({
      pathname: '/maps',
      params: { labId },
    });
  }

  return (
    <DetailSesiScreen
      onAjukanIzin={() =>
        router.push({
          pathname: '/(praktikan)/izin/ajukan/[id]',
          params: { id: sesiId },
        })
      }
      onKembali={kembali}
      onLihatPeta={hasil.sesi?.labId ? lihatPeta : undefined}
      onScanQr={() =>
        router.push({
          pathname: '/(praktikan)/jadwal/pindai',
          params: { id: sesiId },
        })
      }
      profil={<MenuProfilPraktikan />}
      sesi={hasil.sesi}
      status={hasil.status}
      statusKehadiran={hasil.statusKehadiran}
      pesanGalat={hasil.pesanGalat}
      waktuHadir={hasil.waktuHadir}
    />
  );
}
