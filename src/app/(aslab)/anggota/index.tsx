import { AnggotaAslabScreen } from '@/features/aslab/anggota-aslab-screen';
import { useSession } from '@/store/session-store';

export default function AnggotaAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <AnggotaAslabScreen user={user} />;
}
