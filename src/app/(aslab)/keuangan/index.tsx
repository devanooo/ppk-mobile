import { KeuanganAslabScreen } from '@/features/aslab/keuangan-aslab-screen';
import { useSession } from '@/store/session-store';

export default function KeuanganAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <KeuanganAslabScreen />;
}
