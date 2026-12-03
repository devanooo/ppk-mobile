import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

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
  type ItemKeuanganAslab,
  type RentangFilterWaktu,
  type SesiMonitoringAslab,
} from '@/lib/laboratorium';
import { formatRupiah } from '@/lib/tagihan';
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
  daftarKeuangan: ItemKeuanganAslab[];
  statusKeuangan: 'memuat' | 'siap' | 'gagal';
  pesanGalatKeuangan?: string;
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
  daftarKeuangan,
  statusKeuangan,
  pesanGalatKeuangan,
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

  const keuanganTerfilter = useMemo(
    () =>
      daftarKeuangan.filter((item) =>
        apakahDalamRentangWaktu(item.tanggal, rentang, patokanTanggal),
      ),
    [daftarKeuangan, patokanTanggal, rentang],
  );

  const totalDendaLunas = useMemo(
    () =>
      keuanganTerfilter
        .filter((item) => item.status === 'dibayar')
        .reduce((acc, item) => acc + item.nominal, 0),
    [keuanganTerfilter],
  );

  const ringkasanBelumLunas = useMemo(() => {
    let belumDibayar = 0;
    let menunggu = 0;
    for (const item of keuanganTerfilter) {
      if (item.status === 'belum-dibayar') belumDibayar += 1;
      else if (item.status === 'pending') menunggu += 1;
    }
    return { belumDibayar, menunggu };
  }, [keuanganTerfilter]);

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
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-caption text-textSecondary">
                  Penerimaan Denda ({labelRentang})
                </Text>
                <Pressable
                  accessibilityLabel="Buka tab keuangan denda"
                  accessibilityRole="button"
                  hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                  onPress={() => router.push('/(aslab)/keuangan' as Href)}
                  className="active:opacity-70"
                >
                  <Text className="text-caption font-semibold text-primary">
                    Lihat Rincian
                  </Text>
                </Pressable>
              </View>
              {statusKeuangan === 'memuat' ? (
                <Skeleton className="h-8 w-40 rounded-md" />
              ) : statusKeuangan === 'gagal' ? (
                <View className="gap-two">
                  <Text className="text-small text-textSecondary">
                    {pesanGalatKeuangan ??
                      'Data penerimaan denda belum dapat dimuat.'}
                  </Text>
                  <AppButton
                    accessibilityLabel="Muat ulang data penerimaan denda"
                    label="Muat Ulang"
                    onPress={onCobaLagi}
                    size="sm"
                    variant="secondary"
                  />
                </View>
              ) : (
                <>
                  <Text className="text-subtitle font-bold text-text">
                    {formatRupiah(totalDendaLunas)}
                  </Text>
                  <Text className="text-caption text-textSecondary">
                    {ringkasanBelumLunas.belumDibayar} belum bayar ·{' '}
                    {ringkasanBelumLunas.menunggu} menunggu pembayaran
                  </Text>
                </>
              )}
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
