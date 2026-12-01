// Layar riwayat transaksi dan pembayaran Praktikan (DVN-12, DVN-13, DVN-30).
//
// Presentational: menerima props, tidak memanggil Firestore. Route file yang
// memanggil hook, sesuai AGENTS.md bagian "Layar".

import { FlatList, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  HomeButton,
  Screen,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useRuangBawahKonten } from '@/hooks/use-tab-bar-layout';
import { labelStatusPembayaran } from '@/lib/pembayaran-aturan';
import type { Pembayaran } from '@/lib/pembayaran-query';
import { formatRupiah, tanggalTagihanSingkat } from '@/lib/tagihan';

import type { StatusMuat } from './use-tagihan';

type PembayaranScreenProps = {
  pembayaran: Pembayaran[];
  status: StatusMuat;
  pesanGalat?: string;
  onKembali: () => void;
  onCobaLagi: () => void;
};

/** Tone badge per status pembayaran; teksnya tetap tampil (NFR-S4-09). */
function toneStatusPembayaran(
  status: string,
): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'pending') return 'warning';

  return 'neutral';
}

export function PembayaranScreen({
  pembayaran,
  status,
  pesanGalat,
  onKembali,
  onCobaLagi,
}: PembayaranScreenProps) {
  const ruangBawah = useRuangBawahKonten();

  return (
    <Screen padded={false}>
      <View className="gap-two px-three pt-three">
        <View className="flex-row items-center justify-between gap-two">
          <HomeButton onPress={onKembali} />
        </View>

        <Text accessibilityRole="header" className="text-2xl font-semibold text-foreground">
          Riwayat Pembayaran
        </Text>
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
            judul="Riwayat pembayaran gagal dimuat"
            deskripsi={pesanGalat ?? 'Terjadi kesalahan saat memuat data'}
          />
          <AppButton label="Coba lagi" variant="secondary" onPress={onCobaLagi} />
        </View>
      ) : null}

      {status === 'kosong' ? (
        <EmptyState
          judul="Belum ada transaksi"
          deskripsi="Riwayat pembayaran denda kamu akan tampil di sini."
        />
      ) : null}

      {status === 'siap' ? (
        <FlatList
          className="flex-1"
          contentContainerStyle={{ paddingTop: 12, paddingBottom: ruangBawah }}
          data={pembayaran}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View className="h-two" />}
          renderItem={({ item }) => (
            <View className="mx-three rounded-two bg-card px-three py-two">
              <View className="flex-row items-start justify-between gap-two">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">
                    {formatRupiah(item.nominal)}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    Order: {item.orderId}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {tanggalTagihanSingkat(item)}
                    {item.metode ? ` · ${item.metode}` : ''}
                  </Text>
                </View>

                <StatusBadge
                  label={labelStatusPembayaran(item.status)}
                  tone={toneStatusPembayaran(item.status)}
                />
              </View>
            </View>
          )}
        />
      ) : null}
    </Screen>
  );
}
