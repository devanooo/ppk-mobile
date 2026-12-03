import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { EmptyState, Screen } from '@/components/ui';
import {
  FormSesiAslab,
  type DataSesiFormAslab,
} from '@/features/aslab/form-sesi-aslab';
import { useDaftarLaboratorium } from '@/features/aslab/lab/use-laboratorium';
import { useKelasAslab } from '@/features/aslab/use-kelas-aslab';
import { useSesiKelasAslab } from '@/features/aslab/use-sesi-kelas-aslab';
import type { LabTerpilih } from '@/features/maps/pemilihan-lab';
import type { HasilAksiSesi } from '@/lib/sesi';
import { useSession } from '@/store/session-store';

export default function TambahSesiAslabRoute() {
  const { kelasId: kelasIdParam } = useLocalSearchParams<{
    kelasId: string;
  }>();
  const kelasId = Array.isArray(kelasIdParam) ? kelasIdParam[0] : kelasIdParam;
  const { user } = useSession();

  const { daftarKelas, status: statusKelas } = useKelasAslab(
    user?.id,
    user?.mataKuliahId,
  );
  const { data: daftarLab } = useDaftarLaboratorium(user?.mataKuliahId);
  const { buatSesi } = useSesiKelasAslab(kelasId, user?.id);

  const kelas = daftarKelas.find((item) => item.id === kelasId);

  const labAwal = useMemo<LabTerpilih | null>(() => {
    if (!kelas) return null;
    const lab = daftarLab.find((item) => item.id === kelas.labId);
    if (!lab) return null;

    return {
      id: lab.id,
      nama: lab.name,
      latitude: lab.latitude,
      longitude: lab.longitude,
      radiusMeters: lab.radiusMeters,
    };
  }, [daftarLab, kelas]);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  function kembali() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace({
      pathname: '/(aslab)/lab/kelas/[kelasId]',
      params: { kelasId },
    } as never);
  }

  async function simpan(data: DataSesiFormAslab): Promise<HasilAksiSesi> {
    if (!kelas) {
      return { ok: false, pesan: 'Data kelas belum tersedia.' };
    }

    const hasil = await buatSesi({
      asistenId: kelas.asistenId,
      ...data,
    });

    if (hasil.ok) {
      const tujuan = {
        pathname: '/(aslab)/lab/kelas/[kelasId]',
        params: { kelasId, pesan: hasil.pesan, jenis: 'sukses' },
      } as never;

      if (router.canGoBack()) {
        router.dismissTo(tujuan);
      } else {
        router.replace(tujuan);
      }
    }

    return hasil;
  }

  if (statusKelas === 'memuat') {
    return (
      <Screen>
        <EmptyState
          judul="Memuat kelas"
          deskripsi="Sedang mengambil informasi kelas."
        />
      </Screen>
    );
  }

  if (!kelas) {
    return (
      <Screen>
        <EmptyState
          aksi={{ label: 'Kembali', onPress: kembali }}
          deskripsi="Kelas mungkin sudah dihapus atau kamu tidak memiliki akses."
          judul="Kelas tidak ditemukan"
        />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <FormSesiAslab
        daftarLab={daftarLab}
        lab={kelas.lab}
        labAwal={labAwal}
        namaKelas={kelas.nama}
        onBatal={kembali}
        onSimpan={simpan}
        sesi={null}
      />
    </Screen>
  );
}
