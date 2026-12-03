import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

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

type FilterStatusTagihan = 'semua' | 'belum-dibayar' | 'pending' | 'dibayar';

const OPSI_FILTER_STATUS: { id: FilterStatusTagihan; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'belum-dibayar', label: 'Belum Dibayar' },
  { id: 'pending', label: 'Menunggu' },
  { id: 'dibayar', label: 'Lunas' },
];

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
  const [filterStatus, setFilterStatus] =
    useState<FilterStatusTagihan>('semua');

  const terfilter = useMemo(
    () =>
      daftarKeuangan.filter((item) =>
        apakahDalamRentangWaktu(item.tanggal, rentang, patokanTanggal),
      ),
    [daftarKeuangan, patokanTanggal, rentang],
  );

  const ringkasan = useMemo(() => {
    let totalLunas = 0;
    let jumlahLunas = 0;
    let totalBelumLunas = 0;
    let jumlahBelumDibayar = 0;
    let jumlahMenunggu = 0;

    for (const item of terfilter) {
      if (item.status === 'dibayar') {
        totalLunas += item.nominal;
        jumlahLunas += 1;
      } else if (item.status === 'pending') {
        totalBelumLunas += item.nominal;
        jumlahMenunggu += 1;
      } else if (item.status === 'belum-dibayar') {
        totalBelumLunas += item.nominal;
        jumlahBelumDibayar += 1;
      }
    }

    return {
      totalLunas,
      jumlahLunas,
      totalBelumLunas,
      jumlahBelumDibayar,
      jumlahMenunggu,
    };
  }, [terfilter]);

  const jumlahPerFilter: Record<FilterStatusTagihan, number> = {
    semua: terfilter.length,
    'belum-dibayar': ringkasan.jumlahBelumDibayar,
    pending: ringkasan.jumlahMenunggu,
    dibayar: ringkasan.jumlahLunas,
  };

  const daftarTampil = useMemo(
    () =>
      filterStatus === 'semua'
        ? terfilter
        : terfilter.filter((item) => item.status === filterStatus),
    [filterStatus, terfilter],
  );

  return (
    <KerangkaTabAslab
      judul="Keuangan Denda"
      subjudul={namaMataKuliah ?? 'Tagihan denda praktikum'}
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
            <View className="flex-row gap-two">
              <Card tone="muted" className="flex-1 gap-one">
                <Text className="text-caption text-textSecondary">Lunas</Text>
                <Text className="text-subtitle font-bold text-primary">
                  {formatRupiah(ringkasan.totalLunas)}
                </Text>
                <Text className="text-caption text-textSecondary">
                  {ringkasan.jumlahLunas} tagihan
                </Text>
              </Card>

              <Card tone="muted" className="flex-1 gap-one">
                <Text className="text-caption text-textSecondary">
                  Belum Lunas
                </Text>
                <Text className="text-subtitle font-bold text-text">
                  {formatRupiah(ringkasan.totalBelumLunas)}
                </Text>
                <Text className="text-caption text-textSecondary">
                  {ringkasan.jumlahBelumDibayar} belum bayar ·{' '}
                  {ringkasan.jumlahMenunggu} menunggu
                </Text>
              </Card>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="flex-row gap-two"
            >
              {OPSI_FILTER_STATUS.map((opsi) => {
                const aktif = filterStatus === opsi.id;
                return (
                  <Pressable
                    key={opsi.id}
                    accessibilityLabel={`Filter status ${opsi.label}`}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: aktif }}
                    onPress={() => setFilterStatus(opsi.id)}
                    className={`min-h-touch items-center justify-center rounded-lg border px-three ${
                      aktif
                        ? 'border-primary bg-primary'
                        : 'border-border bg-surfaceMuted active:bg-backgroundSelected'
                    }`}
                  >
                    <Text
                      className={`text-small font-semibold ${
                        aktif ? 'text-primaryText' : 'text-textSecondary'
                      }`}
                    >
                      {opsi.label} ({jumlahPerFilter[opsi.id]})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {daftarTampil.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi={
                    terfilter.length === 0
                      ? 'Belum ada tagihan denda pada rentang waktu ini.'
                      : 'Pilih status lain atau ubah rentang waktu.'
                  }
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
                  judul={
                    terfilter.length === 0
                      ? 'Belum ada tagihan'
                      : 'Tidak ada tagihan di status ini'
                  }
                />
              </Card>
            ) : (
              <View className="gap-two">
                {daftarTampil.map((item) => {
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
                        {item.kelasNama} · NIM {item.praktikanNim}
                      </Text>
                      <Text className="text-caption text-textSecondary">
                        {item.status === 'dibayar'
                          ? 'Tanggal pelunasan'
                          : 'Tanggal tagihan'}
                        : {item.tanggalLabel}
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
