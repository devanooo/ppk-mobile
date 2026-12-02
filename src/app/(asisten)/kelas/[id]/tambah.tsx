import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { Card, EmptyState, Screen } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { HeaderAsisten } from '@/features/asisten/header-asisten';

export default function TambahSesiRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const kelasId = Array.isArray(id) ? id[0] : id;

  function kembali() {
    router.replace({
      pathname: '/(asisten)/kelas/[id]',
      params: { id: kelasId },
    });
  }

  return (
    <Screen backgroundClassName="bg-backgroundElement" padded={false}>
      <HeaderAsisten />
      <View
        className="w-full flex-1 self-center justify-center px-three"
        style={{ maxWidth: MaxContentWidth }}
      >
        <Card>
          <EmptyState
            aksi={{ label: 'Kembali', onPress: kembali }}
            deskripsi="Jadwal sesi praktikum dibuat dan dikelola oleh Aslab. Asprak hanya berwenang membuka dan menutup sesi."
            judul="Jadwal sesi dikelola Aslab"
          />
        </Card>
      </View>
    </Screen>
  );
}
