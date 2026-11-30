import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { BottomSheet, ProfileMenu } from '@/components/ui';
import { berandaUntuk } from '@/features/auth/beranda';
import { useSession } from '@/store/session-store';

/**
 * Header standar pada seluruh tab utama Aslab.
 * Menampilkan wordmark, badge peran Aslab, menu profil, dan konfirmasi logout.
 */
export function HeaderAslab() {
  const { user, logout } = useSession();
  const router = useRouter();
  const [lembarTerbuka, setLembarTerbuka] = useState(false);

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  async function keluar() {
    const hasil = await logout();

    if (!hasil.ok) {
      Alert.alert('Gagal keluar', hasil.pesan);
      return;
    }

    setLembarTerbuka(false);
    router.replace('/');
  }

  return (
    <>
      <View className="flex-row items-center justify-between gap-two pb-three">
        <Text
          className="flex-1 text-subtitle font-bold text-primary"
          numberOfLines={1}
        >
          PraktikumKU
        </Text>

        <View className="flex-row items-center gap-two">
          <View className="rounded-pill bg-backgroundSelected px-two py-one">
            <Text className="text-caption font-medium text-primary">
              Aslab
            </Text>
          </View>

          <ProfileMenu
            user={user}
            onHome={() => router.replace(berandaUntuk(user.peran))}
            onLogout={() => setLembarTerbuka(true)}
          />
        </View>
      </View>

      <BottomSheet
        visible={lembarTerbuka}
        onClose={() => setLembarTerbuka(false)}
        judul="Keluar akun?"
        deskripsi="Kamu akan kembali ke halaman awal. Data laboratorium dan sesi tidak dihapus oleh proses logout."
        labelKonfirmasi="Keluar"
        onKonfirmasi={keluar}
        bahaya
      />
    </>
  );
}
