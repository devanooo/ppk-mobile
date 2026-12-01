import { useState } from 'react';

import { DistribusiAslabScreen } from '@/features/aslab/distribusi-aslab-screen';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { useKelasAslab } from '@/features/aslab/use-kelas-aslab';
import { usePenugasanAsprakAslab } from '@/features/aslab/use-penugasan-asprak-aslab';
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

  const {
    daftarMasterAsprak,
    penugasanByKelas,
    status: statusAsprak,
    pesanGalat: pesanGalatAsprak,
    muatUlang: cobaLagiAsprak,
    tugaskanAsprak,
    cabutAsprak,
    simpanBulkAsprak,
  } = usePenugasanAsprakAslab(daftarKelas);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <DistribusiAslabScreen
      daftarKelas={daftarKelas}
      daftarLab={daftarLab}
      daftarMasterAsprak={daftarMasterAsprak}
      daftarPeserta={daftarPeserta}
      kelasIdAktif={kelasAktif?.id ?? ''}
      mataKuliah={mataKuliah}
      onCabutAsprak={cabutAsprak}
      onCobaLagiAsprak={cobaLagiAsprak}
      onCobaLagiKelas={cobaLagiKelas}
      onCobaLagiPeserta={cobaLagiPeserta}
      onHapusPraktikan={hapusPeserta}
      onPilihKelas={setKelasIdPilihan}
      onSimpanBulkAsprak={simpanBulkAsprak}
      onSimpanBulkPraktikan={(baris) => simpanBulk(baris, daftarKelas)}
      onTambahPraktikan={tambahTunggal}
      onTugaskanAsprak={tugaskanAsprak}
      penugasanByKelas={penugasanByKelas}
      pesanGalatAsprak={pesanGalatAsprak}
      pesanGalatKelas={pesanGalatKelas}
      pesanGalatPeserta={pesanGalatPeserta}
      statusAsprak={statusAsprak}
      statusKelas={statusKelas}
      statusPeserta={statusPeserta}
    />
  );
}
