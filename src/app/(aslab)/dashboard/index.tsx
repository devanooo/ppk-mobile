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
    daftarKeuangan,
    statusKeuangan,
    pesanGalatKeuangan,
    status,
    pesanGalat,
    cobaLagi,
  } = useMonitoringAslab(user?.id, user?.mataKuliahId);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <DashboardAslabScreen
      daftarKeuangan={daftarKeuangan}
      daftarSesi={daftarSesi}
      namaMataKuliah={mataKuliah?.nama}
      onCobaLagi={cobaLagi}
      pesanGalat={pesanGalat}
      pesanGalatKeuangan={pesanGalatKeuangan}
      status={status}
      statusKeuangan={statusKeuangan}
      totalKelas={totalKelas}
      totalLabAktif={totalLabAktif}
      totalPraktikanUnik={totalPraktikanUnik}
      user={user}
    />
  );
}
