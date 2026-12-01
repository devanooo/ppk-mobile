// Layar daftar tagihan denda Praktikan (DVN-11, DVN-30).
//
// Presentational: menerima props, tidak memanggil Firestore. Route file yang
// memanggil hook, sesuai AGENTS.md bagian "Layar".

import { SymbolView } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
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
  sedangBayarId?: string;
  tagihanTerpilihId?: string;
  profil?: ReactNode;
  onBayar: (tagihanId: string) => void;
  onBukaRiwayat: () => void;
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
  sedangBayarId,
  tagihanTerpilihId,
  profil,
  onBayar,
  onBukaRiwayat,
  onCobaLagi,
}: DendaScreenProps) {
  const ruangBawah = useRuangBawahKonten();
  const [konfirmasiTagihan, setKonfirmasiTagihan] = useState<Tagihan | null>(null);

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

        <View className="flex-row items-center justify-between gap-two rounded-two bg-surfaceMuted px-three py-two">
          <View className="flex-1">
            <Text className="text-sm text-muted-foreground">Total belum dibayar</Text>
            <Text className="text-xl font-semibold text-foreground">
              {status === 'siap' || status === 'kosong' ? formatRupiah(total) : '—'}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka riwayat pembayaran"
            className="min-h-[44px] flex-row items-center rounded-two bg-card px-three py-two"
            onPress={onBukaRiwayat}
          >
            <SymbolView
              name={{ ios: 'clock.arrow.circlepath', android: 'history' }}
              size={16}
              tintColor="#172554"
            />
            <Text className="ml-one text-sm font-medium text-foreground">Riwayat</Text>
          </Pressable>
        </View>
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
            const sedangDiproses = sedangBayarId === item.id;
            const disorot = tagihanTerpilihId === item.id;

            return (
              <View
                className={
                  disorot
                    ? 'mx-three rounded-two border border-primary bg-card px-three py-two'
                    : 'mx-three rounded-two bg-card px-three py-two'
                }
              >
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
                    disabled={Boolean(sedangBayarId)}
                    className={
                      sedangBayarId
                        ? 'mt-two min-h-[44px] flex-row items-center justify-center rounded-two bg-primary opacity-60'
                        : 'mt-two min-h-[44px] flex-row items-center justify-center rounded-two bg-primary'
                    }
                    onPress={() => setKonfirmasiTagihan(item)}
                  >
                    <SymbolView
                      name={{ ios: 'creditcard', android: 'credit_card' }}
                      size={18}
                      tintColor="white"
                    />
                    <Text className="ml-two text-sm font-semibold text-primaryText">
                      {sedangDiproses ? 'Memproses...' : 'Bayar sekarang'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
        />
      ) : null}

      <BottomSheet
        deskripsi="Kamu akan diarahkan ke halaman Midtrans Sandbox. Status tagihan diperbarui otomatis setelah pembayaran diverifikasi server."
        judul="Lanjutkan pembayaran denda?"
        labelBatal="Batal"
        labelKonfirmasi="Bayar"
        onClose={() => setKonfirmasiTagihan(null)}
        onKonfirmasi={() => {
          if (!konfirmasiTagihan) return;
          const id = konfirmasiTagihan.id;
          setKonfirmasiTagihan(null);
          onBayar(id);
        }}
        visible={Boolean(konfirmasiTagihan)}
      >
        {konfirmasiTagihan ? (
          <View className="gap-one">
            <Text className="text-base font-semibold text-foreground">
              {formatRupiah(konfirmasiTagihan.nominal)}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {alasanTagihan(konfirmasiTagihan)}
            </Text>
          </View>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}
