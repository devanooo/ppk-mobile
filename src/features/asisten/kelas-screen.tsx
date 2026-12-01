
import type { ReactNode } from 'react';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import {
  AppButton,
  AppHeader,
  Card,
  EmptyState,
  Screen,
} from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useRuangBawahKonten } from '@/hooks/use-tab-bar-layout';
import type { Kelas } from '@/lib/kelas';

type KelasAsistenScreenProps = {
  kelas: Kelas[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  profil?: ReactNode;
  onKelolaSesi: (kelas: Kelas) => void;
};

const JUMLAH_AWAL = 2;

export function KelasAsistenScreen({
  kelas,
  status,
  pesanGalat,
  profil,
  onKelolaSesi,
}: KelasAsistenScreenProps) {
  const ruangBawah = useRuangBawahKonten();
  const [tampilSemua, setTampilSemua] = useState(false);

  const kelasTampil = tampilSemua ? kelas : kelas.slice(0, JUMLAH_AWAL);
  const sisaKelas = Math.max(0, kelas.length - JUMLAH_AWAL);

  return (
    <Screen edges={['top', 'left', 'right']} padded={false}>
      <View
        className="w-full flex-1 self-center"
        style={{ maxWidth: MaxContentWidth }}
      >
        <FlatList
          data={kelasTampil}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-twoHalf px-three"
          contentContainerStyle={{ paddingBottom: ruangBawah }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View className="pt-three">
              <AppHeader aksi={profil} peran="asprak" />

              <Text
                accessibilityRole="header"
                className="mt-four text-title font-semibold text-primary"
              >
                Kelas
              </Text>

              <Text className="mt-two text-small text-textSecondary">
                {kelas.length} kelas yang kamu ampu.
              </Text>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              deskripsi={
                hasilPesanKosong(status, pesanGalat) ??
                'Kelas yang kamu ampu akan muncul di sini.'
              }
              judul={hasilJudulKosong(status)}
            />
          }
          ListFooterComponent={
            sisaKelas > 0 && !tampilSemua ? (
              <Pressable
                accessibilityLabel={`Lihat ${sisaKelas} kelas lainnya`}
                accessibilityRole="button"
                onPress={() => setTampilSemua(true)}
                className="min-h-touch items-center justify-center px-three active:opacity-60"
              >
                <Text className="text-small font-semibold text-primary">
                  Lihat {sisaKelas} kelas lainnya
                </Text>
              </Pressable>
            ) : undefined
          }
          renderItem={({ item }) => (
            <KartuKelas
              kelas={item}
              onKelolaSesi={() => onKelolaSesi(item)}
            />
          )}
        />
      </View>
    </Screen>
  );
}

function KartuKelas({
  kelas,
  onKelolaSesi,
}: {
  kelas: Kelas;
  onKelolaSesi: () => void;
}) {
  return (
    <Card tone="muted">
      <Text className="text-subtitle font-semibold text-primary">
        {kelas.nama}
      </Text>

      <Text className="mt-one text-small text-textSecondary">
        {kelas.lab} · {kelas.pesertaIds.length} peserta
      </Text>

      <AppButton
        className="mt-three"
        label="Lihat Sesi"
        onPress={onKelolaSesi}
        size="sm"
        variant="secondary"
      />
    </Card>
  );
}

function hasilJudulKosong(status: 'memuat' | 'siap' | 'gagal'): string {
  if (status === 'memuat') return 'Memuat kelas...';
  if (status === 'gagal') return 'Data kelas belum tersedia';
  return 'Belum ada kelas';
}

function hasilPesanKosong(
  status: 'memuat' | 'siap' | 'gagal',
  pesanGalat?: string,
): string | undefined {
  if (status === 'gagal') return pesanGalat;
  if (status === 'memuat') return 'Sedang mengambil data kelas.';
  return undefined;
}

export type { KelasAsistenScreenProps };
