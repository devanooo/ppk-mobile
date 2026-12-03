import { router, useLocalSearchParams } from 'expo-router';

import { KelolaSesiAslabScreen } from '@/features/aslab/kelola-sesi-aslab-screen';
import { useKelasAslab } from '@/features/aslab/use-kelas-aslab';
import { useSesiKelasAslab } from '@/features/aslab/use-sesi-kelas-aslab';
import { useSession } from '@/store/session-store';

export default function KelolaSesiAslabRoute() {
  const {
    kelasId: kelasIdParam,
    pesan: pesanParam,
    jenis: jenisParam,
  } = useLocalSearchParams<{
    kelasId: string;
    pesan?: string;
    jenis?: 'sukses' | 'gagal';
  }>();
  const kelasId = Array.isArray(kelasIdParam) ? kelasIdParam[0] : kelasIdParam;
  const pesanAwal = Array.isArray(pesanParam) ? pesanParam[0] : pesanParam;
  const jenisAwal = Array.isArray(jenisParam) ? jenisParam[0] : jenisParam;

  const { user } = useSession();
  const { daftarKelas, status: statusKelas } = useKelasAslab(
    user?.id,
    user?.mataKuliahId,
  );
  const {
    daftarSesi,
    status: statusSesi,
    pesanGalat,
    cobaLagi,
    hapusSesi,
  } = useSesiKelasAslab(kelasId, user?.id);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  const kelas = daftarKelas.find((item) => item.id === kelasId) ?? null;
  const statusGabungan =
    statusKelas === 'memuat' || statusSesi === 'memuat'
      ? 'memuat'
      : statusSesi;

  return (
    <KelolaSesiAslabScreen
      daftarSesi={daftarSesi}
      jenisAwal={jenisAwal}
      kelas={kelas}
      onCobaLagi={cobaLagi}
      onEditSesi={(sesiId) =>
        router.push({
          pathname: '/(aslab)/lab/kelas/[kelasId]/edit/[sesiId]',
          params: { kelasId, sesiId },
        } as never)
      }
      onHapusSesi={hapusSesi}
      onKembali={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(aslab)/lab' as never);
        }
      }}
      onTambahSesi={() =>
        router.push({
          pathname: '/(aslab)/lab/kelas/[kelasId]/tambah',
          params: { kelasId },
        } as never)
      }
      onTutupPesanAwal={() =>
        router.setParams({ pesan: undefined, jenis: undefined } as never)
      }
      pesanAwal={pesanAwal}
      pesanGalat={pesanGalat}
      status={statusGabungan}
    />
  );
}
