import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import type { BadgeTone } from '@/components/ui/status-badge';
import { useTheme } from '@/hooks/use-theme';
import {
  apakahDalamRentangWaktu,
  formatLabelRentangPatokan,
  type ItemKeuanganAslab,
  type RentangFilterWaktu,
} from '@/lib/laboratorium';
import { formatRupiah, labelStatusTagihan } from '@/lib/tagihan';
import type { StatusTagihanFirestore } from '@/types/firestore';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import { FilterRentangWaktu } from './komponen-monitoring-sesi';

const TONE_STATUS_TAGIHAN: Record<StatusTagihanFirestore, BadgeTone> = {
  dibayar: 'success',
  pending: 'warning',
  'belum-dibayar': 'neutral',
  gagal: 'danger',
};

type KeuanganAslabScreenProps = {
  namaMataKuliah?: string;
  daftarKeuangan: ItemKeuanganAslab[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  onCobaLagi: () => void;
};

export function KeuanganAslabScreen({
  namaMataKuliah,
  daftarKeuangan,
  status,
  pesanGalat,
  onCobaLagi,
}: KeuanganAslabScreenProps) {
  const tema = useTheme();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('bulan');
  const [patokanTanggal, setPatokanTanggal] = useState(() => new Date());

  const terfilter = useMemo(
    () =>
      daftarKeuangan.filter((item) =>
        apakahDalamRentangWaktu(item.tanggal, rentang, patokanTanggal),
      ),
    [daftarKeuangan, patokanTanggal, rentang],
  );

  const totalLunas = useMemo(
    () =>
      terfilter
        .filter((item) => item.status === 'dibayar')
        .reduce((acc, item) => acc + item.nominal, 0),
    [terfilter],
  );

  const jumlahLunas = useMemo(
    () => terfilter.filter((item) => item.status === 'dibayar').length,
    [terfilter],
  );

  const labelRentang = formatLabelRentangPatokan(patokanTanggal, rentang);

  return (
    <KerangkaTabAslab
      judul="Keuangan Denda"
      subjudul={
        namaMataKuliah
          ? `${namaMataKuliah} · Riwayat tagihan denda keterlambatan`
          : 'Riwayat tagihan denda keterlambatan'
      }
    >
      <View className="gap-three">
        <FilterRentangWaktu
          onPilih={setRentang}
          onUbahPatokan={setPatokanTanggal}
          patokanTanggal={patokanTanggal}
          rentang={rentang}
        />

        {status === 'memuat' ? (
          <View className="gap-two">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </View>
        ) : null}

        {status === 'gagal' ? (
          <Card tone="muted" className="gap-three">
            <Banner
              jenis="gagal"
              pesan={pesanGalat ?? 'Gagal memuat data keuangan denda.'}
            />
            <AppButton
              accessibilityLabel="Muat ulang keuangan denda"
              label="Coba Lagi"
              onPress={onCobaLagi}
              size="sm"
              variant="secondary"
            />
          </Card>
        ) : null}

        {status === 'siap' ? (
          <>
            <Card tone="muted" className="gap-one">
              <Text className="text-caption text-textSecondary">
                Total Denda Terverifikasi Lunas ({labelRentang})
              </Text>
              <Text className="text-title font-bold text-primary">
                {formatRupiah(totalLunas)}
              </Text>
              <Text className="text-caption text-textSecondary">
                {jumlahLunas} lunas dari {terfilter.length} catatan tagihan pada
                rentang ini
              </Text>
            </Card>

            {terfilter.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi="Belum ada transaksi denda praktikum pada rentang waktu ini."
                  ikon={
                    <SymbolView
                      name={{
                        ios: 'banknote',
                        android: 'payments',
                        web: 'payments',
                      }}
                      size={32}
                      tintColor={tema.primary}
                    />
                  }
                  judul="Belum ada riwayat keuangan"
                />
              </Card>
            ) : (
              <View className="gap-two">
                {terfilter.map((item) => {
                  const tone = TONE_STATUS_TAGIHAN[item.status] ?? 'neutral';
                  return (
                    <Card key={item.id} tone="default" className="gap-one">
                      <View className="flex-row items-center justify-between gap-two">
                        <Text className="flex-1 text-body font-semibold text-text">
                          {item.praktikanNama}
                        </Text>
                        <StatusBadge
                          label={labelStatusTagihan(item.status)}
                          tone={tone}
                        />
                      </View>
                      <Text className="text-small font-semibold text-primary">
                        {formatRupiah(item.nominal)} · {item.alasan}
                      </Text>
                      <Text className="text-caption text-textSecondary">
                        {item.kelasNama} ({item.labNama}) · NIM{' '}
                        {item.praktikanNim}
                      </Text>
                      <Text className="text-caption text-textSecondary">
                        Tanggal tagihan: {item.tanggalLabel}
                      </Text>
                    </Card>
                  );
                })}
              </View>
            )}
          </>
        ) : null}
      </View>
    </KerangkaTabAslab>
  );
}
