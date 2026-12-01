
import { useRouter } from 'expo-router';

import { LayarPindai } from '@/features/presensi/layar-pindai';
import { useLayarPindai } from '@/features/presensi/use-layar-pindai';
import { useSession } from '@/store/session-store';

export default function PresensiQrPraktikanRoute() {
  const router = useRouter();
  const { user } = useSession();

  const layar = useLayarPindai('', user?.id ?? '');

  if (!user || user.peran !== 'praktikan') return null;

  return (
    <LayarPindai
      {...layar}
      onKembali={() => {
        if (router.canGoBack()) {
          router.back();
          return;
        }

        router.replace('/(praktikan)/jadwal');
      }}
    />
  );
}
