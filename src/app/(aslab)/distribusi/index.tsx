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
  const [kelasAsalPindahId, setKelasAsalPindahId] = useState('');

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
  const kelasAsalPindah =
    daftarKelas.find((k) => k.id === kelasAsalPindahId) ?? daftarKelas[0];

  const {
    daftarMasterPraktikan,
    daftarPeserta,
    status: statusPeserta,
    pesanGalat: pesanGalatPeserta,
    muatUlang: cobaLagiPeserta,
    tambahTunggal,
    hapusPeserta,
    simpanBulk,
  } = usePesertaKelasAslab(kelasAktif?.id, kelasAktif?.pesertaIds);

  const {
    daftarPeserta: daftarPesertaPindah,
    status: statusPesertaPindah,
    pesanGalat: pesanGalatPesertaPindah,
    muatUlang: cobaLagiPesertaPindah,
    pindahkanPraktikan,
  } = usePesertaKelasAslab(kelasAsalPindah?.id, kelasAsalPindah?.pesertaIds);

  const {
    daftarMasterAsprak,
    penugasanByKelas,
    status: statusAsprak,
    pesanGalat: pesanGalatAsprak,
    muatUlang: cobaLagiAsprak,
    tugaskanAsprak,
    cabutAsprak,
    simpanBulkAsprak,
    pindahkanAsprak,
  } = usePenugasanAsprakAslab(daftarKelas);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return (
    <DistribusiAslabScreen
      daftarKelas={daftarKelas}
      daftarLab={daftarLab}
      daftarMasterAsprak={daftarMasterAsprak}
      daftarMasterPraktikan={daftarMasterPraktikan}
      daftarPeserta={daftarPeserta}
      daftarPesertaPindah={daftarPesertaPindah}
      kelasAsalPindahId={kelasAsalPindah?.id ?? ''}
      kelasIdAktif={kelasAktif?.id ?? ''}
      mataKuliah={mataKuliah}
      onCabutAsprak={cabutAsprak}
      onCobaLagiAsprak={cobaLagiAsprak}
      onCobaLagiKelas={cobaLagiKelas}
      onCobaLagiPeserta={cobaLagiPeserta}
      onCobaLagiPesertaPindah={cobaLagiPesertaPindah}
      onHapusPraktikan={hapusPeserta}
      onPilihKelas={setKelasIdPilihan}
      onPilihKelasAsalPindah={setKelasAsalPindahId}
      onPindahkanAsprak={pindahkanAsprak}
      onPindahkanPraktikan={pindahkanPraktikan}
      onSimpanBulkAsprak={simpanBulkAsprak}
      onSimpanBulkPraktikan={(baris) => simpanBulk(baris, daftarKelas)}
      onTambahPraktikan={tambahTunggal}
      onTugaskanAsprak={tugaskanAsprak}
      penugasanByKelas={penugasanByKelas}
      pesanGalatAsprak={pesanGalatAsprak}
      pesanGalatKelas={pesanGalatKelas}
      pesanGalatPeserta={pesanGalatPeserta}
      pesanGalatPesertaPindah={pesanGalatPesertaPindah}
      statusAsprak={statusAsprak}
      statusKelas={statusKelas}
      statusPeserta={statusPeserta}
      statusPesertaPindah={statusPesertaPindah}
    />
  );
}
