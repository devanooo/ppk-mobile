import { useState } from 'react';

import { DistribusiAslabScreen } from '@/features/aslab/distribusi-aslab-screen';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { useKelasAslab } from '@/features/aslab/use-kelas-aslab';
import { usePesertaKelasAslab } from '@/features/aslab/use-peserta-kelas-aslab';
import { useSession } from '@/store/session-store';

export default function DistribusiAslabRoute() {
  const { user } = useSession();
  const [kelasIdPilihan, setKelasIdPilihan] = useState('');

  const { data: daftarLab } = useDaftarLaboratorium(user?.mataKuliahId);
  const {
    daftarKelas,
    mataKuliah,
    status: statusKelas,
    pesanGalat: pesanGalatKelas,
    cobaLagi: cobaLagiKelas,
  } = useKelasAslab(user?.id, user?.mataKuliahId);

  const kelasAktif =
    daftarKelas.find((k) => k.id === kelasIdPilihan) ?? daftarKelas[0];

  const {
    daftarPeserta,
    status: statusPeserta,
    pesanGalat: pesanGalatPeserta,
    muatUlang: cobaLagiPeserta,
    tambahTunggal,
    hapusPeserta,
    simpanBulk,
  } = usePesertaKelasAslab(kelasAktif?.id, kelasAktif?.pesertaIds);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <DistribusiAslabScreen
      daftarKelas={daftarKelas}
      daftarLab={daftarLab}
      daftarPeserta={daftarPeserta}
      kelasIdAktif={kelasAktif?.id ?? ''}
      mataKuliah={mataKuliah}
      onCobaLagiKelas={cobaLagiKelas}
      onCobaLagiPeserta={cobaLagiPeserta}
      onHapusPraktikan={hapusPeserta}
      onPilihKelas={setKelasIdPilihan}
      onSimpanBulkPraktikan={(baris) => simpanBulk(baris, daftarKelas)}
      onTambahPraktikan={tambahTunggal}
      pesanGalatKelas={pesanGalatKelas}
      pesanGalatPeserta={pesanGalatPeserta}
      statusKelas={statusKelas}
      statusPeserta={statusPeserta}
    />
  );
}
