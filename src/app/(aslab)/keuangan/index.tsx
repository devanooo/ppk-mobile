import { KeuanganAslabScreen } from '@/features/aslab/keuangan-aslab-screen';
import { useKeuanganAslab } from '@/features/aslab/use-keuangan-aslab';
import { useSession } from '@/store/session-store';

export default function KeuanganAslabRoute() {
  const { user } = useSession();
  const { mataKuliah, daftarKeuangan, status, pesanGalat, cobaLagi } =
    useKeuanganAslab(user?.id, user?.mataKuliahId);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <KeuanganAslabScreen
      daftarKeuangan={daftarKeuangan}
      namaMataKuliah={mataKuliah?.nama}
      onCobaLagi={cobaLagi}
      pesanGalat={pesanGalat}
      status={status}
    />
  );
}
