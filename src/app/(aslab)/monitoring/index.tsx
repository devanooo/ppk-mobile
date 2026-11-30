import { MonitoringAslabScreen } from '@/features/aslab/monitoring-aslab-screen';
import { useSession } from '@/store/session-store';

export default function MonitoringAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <MonitoringAslabScreen />;
}
