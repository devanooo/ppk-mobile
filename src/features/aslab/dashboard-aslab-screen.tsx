import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  SectionHeader,
  Skeleton,
} from '@/components/ui';
import {
  apakahDalamRentangWaktu,
  formatLabelRentangPatokan,
  type RentangFilterWaktu,
  type SesiMonitoringAslab,
} from '@/lib/laboratorium';
import type { User } from '@/types';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import {
  FilterRentangWaktu,
  HeaderKelompokSesi,
  KartuSesiMonitoring,
} from './komponen-monitoring-sesi';

const MAKS_CUPLIKAN_DASHBOARD = 3;

type DashboardAslabScreenProps = {
  user: User;
  namaMataKuliah?: string;
  totalLabAktif: number;
  totalKelas: number;
  totalPraktikanUnik: number;
  daftarSesi: SesiMonitoringAslab[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  onCobaLagi: () => void;
};

export function DashboardAslabScreen({
  user,
  namaMataKuliah,
  totalLabAktif,
  totalKelas,
  totalPraktikanUnik,
  daftarSesi,
  status,
  pesanGalat,
  onCobaLagi,
}: DashboardAslabScreenProps) {
  const router = useRouter();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('minggu');
  const [patokanTanggal, setPatokanTanggal] = useState(() => new Date());
  const [kelompokTerbuka, setKelompokTerbuka] = useState({
    berlangsung: true,
    akanDatang: true,
    riwayat: true,
  });

  function toggleKelompok(kunci: keyof typeof kelompokTerbuka) {
    setKelompokTerbuka((sebelum) => ({
      ...sebelum,
      [kunci]: !sebelum[kunci],
    }));
  }

  function bukaDetailSesi(sesiId: string) {
    router.push({
      pathname: '/(aslab)/monitoring/[sesiId]',
      params: { sesiId, from: 'dashboard' },
    } as Href);
  }

  const sesiTerfilter = useMemo(
    () =>
      daftarSesi.filter((item) =>
        apakahDalamRentangWaktu(item.tanggal, rentang, patokanTanggal),
      ),
    [daftarSesi, patokanTanggal, rentang],
  );

  const berlangsung = useMemo(
    () => sesiTerfilter.filter((item) => item.status === 'dibuka'),
    [sesiTerfilter],
  );
  const akanDatang = useMemo(
    () => sesiTerfilter.filter((item) => item.status === 'belum-dibuka'),
    [sesiTerfilter],
  );
  const riwayat = useMemo(
    () =>
      sesiTerfilter
        .filter((item) => item.status === 'ditutup')
        .slice()
        .reverse(),
    [sesiTerfilter],
  );

  const labelRentang = formatLabelRentangPatokan(patokanTanggal, rentang);

  return (
    <KerangkaTabAslab
      judul="Dashboard Aslab"
      subjudul={
        namaMataKuliah ? `${user.nama} · ${namaMataKuliah}` : user.nama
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
            <Skeleton className="h-32 w-full rounded-lg" />
          </View>
        ) : null}

        {status === 'gagal' ? (
          <Card tone="muted" className="gap-three">
            <Banner
              jenis="gagal"
              pesan={pesanGalat ?? 'Gagal memuat ringkasan laboratorium.'}
            />
            <AppButton
              accessibilityLabel="Muat ulang dashboard aslab"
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
                <Text className="text-caption text-textSecondary">
                  Ruang Lab Aktif
                </Text>
                <Text className="text-title font-bold text-primary">
                  {totalLabAktif}
                </Text>
                <Text className="text-caption text-textSecondary">
                  {totalKelas} kelas terdaftar
                </Text>
              </Card>

              <Card tone="muted" className="flex-1 gap-one">
                <Text className="text-caption text-textSecondary">
                  Praktikan Unik
                </Text>
                <Text className="text-title font-bold text-primary">
                  {totalPraktikanUnik}
                </Text>
                <Text className="text-caption text-textSecondary">
                  Tersinkron dari kelas
                </Text>
              </Card>
            </View>

            <Card tone="muted" className="gap-one">
              <Text className="text-caption text-textSecondary">
                Penerimaan Denda ({labelRentang})
              </Text>
              <Text className="text-small font-medium text-textSecondary">
                Ringkasan penerimaan denda akan aktif pada Tahap 8 setelah
                modul keuangan terhubung.
              </Text>
            </Card>

            <SectionHeader
              aksi={{
                label: 'Monitoring',
                onPress: () => router.push('/(aslab)/monitoring' as Href),
              }}
              judul="Status Kegiatan Lab"
            />

            {sesiTerfilter.length === 0 ? (
              <Card tone="muted">
                <EmptyState
                  deskripsi="Belum ada jadwal praktikum pada rentang waktu ini."
                  judul="Tidak ada kegiatan"
                />
              </Card>
            ) : (
              <View className="gap-three">
                {berlangsung.length > 0 ? (
                  <View className="gap-two">
                    <HeaderKelompokSesi
                      judul="Sedang Berlangsung"
                      jumlah={berlangsung.length}
                      onToggle={() => toggleKelompok('berlangsung')}
                      terbuka={kelompokTerbuka.berlangsung}
                    />
                    {kelompokTerbuka.berlangsung
                      ? berlangsung
                          .slice(0, MAKS_CUPLIKAN_DASHBOARD)
                          .map((sesi) => (
                            <KartuSesiMonitoring
                              key={sesi.id}
                              onPress={() => bukaDetailSesi(sesi.id)}
                              sesi={sesi}
                            />
                          ))
                      : null}
                  </View>
                ) : null}

                {akanDatang.length > 0 ? (
                  <View className="gap-two">
                    <HeaderKelompokSesi
                      judul="Jadwal Akan Datang"
                      jumlah={akanDatang.length}
                      onToggle={() => toggleKelompok('akanDatang')}
                      terbuka={kelompokTerbuka.akanDatang}
                    />
                    {kelompokTerbuka.akanDatang
                      ? akanDatang
                          .slice(0, MAKS_CUPLIKAN_DASHBOARD)
                          .map((sesi) => (
                            <KartuSesiMonitoring
                              key={sesi.id}
                              onPress={() => bukaDetailSesi(sesi.id)}
                              sesi={sesi}
                              tone="muted"
                            />
                          ))
                      : null}
                  </View>
                ) : null}

                {riwayat.length > 0 ? (
                  <View className="gap-two">
                    <HeaderKelompokSesi
                      judul="Riwayat Kegiatan"
                      jumlah={riwayat.length}
                      onToggle={() => toggleKelompok('riwayat')}
                      terbuka={kelompokTerbuka.riwayat}
                    />
                    {kelompokTerbuka.riwayat
                      ? riwayat
                          .slice(0, MAKS_CUPLIKAN_DASHBOARD)
                          .map((sesi) => (
                            <KartuSesiMonitoring
                              key={sesi.id}
                              onPress={() => bukaDetailSesi(sesi.id)}
                              sesi={sesi}
                              tone="muted"
                            />
                          ))
                      : null}
                  </View>
                ) : null}
              </View>
            )}
          </>
        ) : null}
      </View>
    </KerangkaTabAslab>
  );
}
