import { DistribusiAslabScreen } from '@/features/aslab/distribusi-aslab-screen';
import { useSession } from '@/store/session-store';

export default function DistribusiAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <DistribusiAslabScreen />;
}
