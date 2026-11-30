// Layar daftar tagihan denda Praktikan (DVN-11).
//
// Presentational: menerima props, tidak memanggil Firestore. Route file yang
// memanggil hook, sesuai AGENTS.md bagian "Layar".
//
// AC DVN-11: "Daftar tagihan milik sendiri tampil; rincian nominal dan alasan
// tampil; state kosong dan gagal tersedia".

import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  EmptyState,
  Screen,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useRuangBawahKonten } from '@/hooks/use-tab-bar-layout';
import {
  alasanTagihan,
  formatRupiah,
  labelStatusTagihan,
  tanggalTagihanSingkat,
  type Tagihan,
} from '@/lib/tagihan';

import type { StatusMuat } from './use-tagihan';

type DendaScreenProps = {
  tagihan: Tagihan[];
  status: StatusMuat;
  pesanGalat?: string;
  /** Pesan gagal dari aksi bayar; bukan bagian dari state muat data. */
  pesanAksi?: string;
  profil?: ReactNode;
  onBayar: (tagihanId: string) => void;
  onCobaLagi: () => void;
};

/** Tone badge per status tagihan; teksnya tetap tampil (NFR-S4-09). */
function toneStatus(status: string): 'success' | 'neutral' | 'danger' | 'warning' {
  if (status === 'dibayar') return 'success';
  if (status === 'gagal') return 'danger';
  if (status === 'pending') return 'warning';

  return 'neutral';
}

export function DendaScreen({
  tagihan,
  status,
  pesanGalat,
  pesanAksi,
  profil,
  onBayar,
  onCobaLagi,
}: DendaScreenProps) {
  const ruangBawah = useRuangBawahKonten();

  const total = tagihan
    .filter((item) => item.status !== 'dibayar')
    .reduce((jumlah, item) => jumlah + (Number(item.nominal) || 0), 0);

  return (
    <Screen padded={false}>
      <View className="gap-two px-three pt-three">
        <View className="flex-row items-center justify-between">
          <Text className="text-2xl font-semibold text-foreground">Denda</Text>
          {profil}
        </View>

        {pesanAksi ? <Banner jenis="gagal" pesan={pesanAksi} /> : null}

        {status === 'siap' || status === 'kosong' ? (
          <View className="rounded-two bg-surfaceMuted px-three py-two">
            <Text className="text-sm text-muted-foreground">Total belum dibayar</Text>
            <Text className="text-xl font-semibold text-foreground">
              {formatRupiah(total)}
            </Text>
          </View>
        ) : null}
      </View>

      {status === 'memuat' ? (
        <View className="gap-two px-three pt-three">
          {[0, 1, 2].map((kunci) => (
            <Skeleton key={kunci} className="h-20 rounded-two" />
          ))}
        </View>
      ) : null}

      {status === 'gagal' ? (
        <View className="gap-two px-three pt-three">
          <EmptyState
            judul="Daftar denda gagal dimuat"
            deskripsi={pesanGalat ?? 'Terjadi kesalahan saat memuat data'}
          />
          <AppButton label="Coba lagi" variant="secondary" onPress={onCobaLagi} />
        </View>
      ) : null}

      {status === 'kosong' ? (
        <EmptyState
          judul="Tidak ada denda"
          deskripsi="Semua presensi kamu tercatat tepat waktu."
        />
      ) : null}

      {status === 'siap' ? (
        <FlatList
          className="flex-1"
          contentContainerStyle={{ paddingTop: 12, paddingBottom: ruangBawah }}
          data={tagihan}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View className="h-two" />}
          renderItem={({ item }) => {
            const lunas = item.status === 'dibayar';

            return (
              <View className="mx-three rounded-two bg-card px-three py-two">
                <View className="flex-row items-start justify-between gap-two">
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-foreground">
                      {formatRupiah(item.nominal)}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                      {alasanTagihan(item)}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      {tanggalTagihanSingkat(item)}
                    </Text>
                  </View>

                  <StatusBadge
                    label={labelStatusTagihan(item.status)}
                    tone={toneStatus(item.status)}
                  />
                </View>

                {!lunas ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Bayar denda ${formatRupiah(item.nominal)}`}
                    className="mt-two min-h-[44px] flex-row items-center justify-center rounded-two bg-primary"
                    onPress={() => onBayar(item.id)}
                  >
                    <SymbolView
                      name={{ ios: 'creditcard', android: 'credit_card' }}
                      size={18}
                      tintColor="white"
                    />
                    <Text className="ml-two text-sm font-semibold text-primaryText">
                      Bayar sekarang
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      ) : null}
    </Screen>
  );
}