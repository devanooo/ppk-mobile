import { DashboardAslabScreen } from '@/features/aslab/dashboard-aslab-screen';
import { useSession } from '@/store/session-store';

export default function DashboardAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <DashboardAslabScreen user={user} />;
}
