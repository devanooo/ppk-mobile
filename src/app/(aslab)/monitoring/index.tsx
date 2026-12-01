import { MonitoringAslabScreen } from '@/features/aslab/monitoring-aslab-screen';
import { useMonitoringAslab } from '@/features/aslab/use-monitoring-aslab';
import { useSession } from '@/store/session-store';

export default function MonitoringAslabRoute() {
  const { user } = useSession();
  const { daftarSesi, status, pesanGalat, cobaLagi } = useMonitoringAslab(
    user?.id,
    user?.mataKuliahId,
  );

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <MonitoringAslabScreen
      daftarSesi={daftarSesi}
      onCobaLagi={cobaLagi}
      pesanGalat={pesanGalat}
      status={status}
    />
  );
}
