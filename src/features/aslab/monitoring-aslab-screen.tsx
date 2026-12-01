import { useRouter, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  SearchBar,
  Skeleton,
} from '@/components/ui';
import {
  apakahDalamRentangWaktu,
  type RentangFilterWaktu,
  type SesiMonitoringAslab,
} from '@/lib/laboratorium';

import { KerangkaTabAslab } from './kerangka-tab-aslab';
import {
  FilterRentangWaktu,
  HeaderKelompokSesi,
  KartuSesiMonitoring,
} from './komponen-monitoring-sesi';

type MonitoringAslabScreenProps = {
  daftarSesi: SesiMonitoringAslab[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  onCobaLagi: () => void;
};

export function MonitoringAslabScreen({
  daftarSesi,
  status,
  pesanGalat,
  onCobaLagi,
}: MonitoringAslabScreenProps) {
  const router = useRouter();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('bulan');
  const [patokanTanggal, setPatokanTanggal] = useState(() => new Date());
  const [kataKunci, setKataKunci] = useState('');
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
      params: { sesiId, from: 'monitoring' },
    } as Href);
  }

  const sesiTerfilter = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();
    return daftarSesi.filter((item) => {
      if (!apakahDalamRentangWaktu(item.tanggal, rentang, patokanTanggal)) {
        return false;
      }
      if (!cari) return true;
      return (
        item.kelasNama.toLowerCase().includes(cari) ||
        item.labNama.toLowerCase().includes(cari) ||
        item.asprakNama.toLowerCase().includes(cari)
      );
    });
  }, [daftarSesi, kataKunci, patokanTanggal, rentang]);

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

  return (
    <KerangkaTabAslab
      judul="Monitoring Sesi"
      subjudul="Jadwal & sesi dikelola operasional oleh Asprak"
    >
      <View className="gap-three">
        <FilterRentangWaktu
          onPilih={setRentang}
          onUbahPatokan={setPatokanTanggal}
          patokanTanggal={patokanTanggal}
          rentang={rentang}
        />

        <SearchBar
          accessibilityLabel="Cari sesi berdasarkan kelas, lab, atau Asprak"
          nilai={kataKunci}
          onUbah={setKataKunci}
          placeholder="Cari kelas, lab, atau Asprak..."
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
              pesan={pesanGalat ?? 'Gagal memuat aktivitas praktikum.'}
            />
            <AppButton
              accessibilityLabel="Muat ulang monitoring sesi"
              label="Coba Lagi"
              onPress={onCobaLagi}
              size="sm"
              variant="secondary"
            />
          </Card>
        ) : null}

        {status === 'siap' ? (
          <>
            <HeaderKelompokSesi
              judul="Sedang Berlangsung"
              jumlah={berlangsung.length}
              onToggle={() => toggleKelompok('berlangsung')}
              terbuka={kelompokTerbuka.berlangsung}
            />
            {kelompokTerbuka.berlangsung ? (
              berlangsung.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    deskripsi="Tidak ada sesi praktikum yang sedang dibuka pada filter ini."
                    judul="Belum ada sesi aktif"
                  />
                </Card>
              ) : (
                <View className="gap-two">
                  {berlangsung.map((sesi) => (
                    <KartuSesiMonitoring
                      key={sesi.id}
                      onPress={() => bukaDetailSesi(sesi.id)}
                      sesi={sesi}
                    />
                  ))}
                </View>
              )
            ) : null}

            <HeaderKelompokSesi
              judul="Jadwal Akan Datang"
              jumlah={akanDatang.length}
              onToggle={() => toggleKelompok('akanDatang')}
              terbuka={kelompokTerbuka.akanDatang}
            />
            {kelompokTerbuka.akanDatang ? (
              akanDatang.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    deskripsi="Belum ada jadwal mendatang pada rentang filter ini."
                    judul="Tidak ada jadwal mendatang"
                  />
                </Card>
              ) : (
                <View className="gap-two">
                  {akanDatang.map((sesi) => (
                    <KartuSesiMonitoring
                      key={sesi.id}
                      onPress={() => bukaDetailSesi(sesi.id)}
                      sesi={sesi}
                      tone="muted"
                    />
                  ))}
                </View>
              )
            ) : null}

            <HeaderKelompokSesi
              judul="Riwayat Kegiatan"
              jumlah={riwayat.length}
              onToggle={() => toggleKelompok('riwayat')}
              terbuka={kelompokTerbuka.riwayat}
            />
            {kelompokTerbuka.riwayat ? (
              riwayat.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    deskripsi="Belum ada sesi selesai pada rentang filter ini."
                    judul="Riwayat kosong"
                  />
                </Card>
              ) : (
                <View className="gap-two">
                  {riwayat.map((sesi) => (
                    <KartuSesiMonitoring
                      key={sesi.id}
                      onPress={() => bukaDetailSesi(sesi.id)}
                      sesi={sesi}
                      tone="muted"
                    />
                  ))}
                </View>
              )
            ) : null}
          </>
        ) : null}
      </View>
    </KerangkaTabAslab>
  );
}
