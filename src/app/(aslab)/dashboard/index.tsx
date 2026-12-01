import { DashboardAslabScreen } from '@/features/aslab/dashboard-aslab-screen';
import { useMonitoringAslab } from '@/features/aslab/use-monitoring-aslab';
import { useSession } from '@/store/session-store';

export default function DashboardAslabRoute() {
  const { user } = useSession();
  const {
    mataKuliah,
    totalLabAktif,
    totalKelas,
    totalPraktikanUnik,
    daftarSesi,
    status,
    pesanGalat,
    cobaLagi,
  } = useMonitoringAslab(user?.id, user?.mataKuliahId);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <DashboardAslabScreen
      daftarSesi={daftarSesi}
      namaMataKuliah={mataKuliah?.nama}
      onCobaLagi={cobaLagi}
      pesanGalat={pesanGalat}
      status={status}
      totalKelas={totalKelas}
      totalLabAktif={totalLabAktif}
      totalPraktikanUnik={totalPraktikanUnik}
      user={user}
    />
  );
}
