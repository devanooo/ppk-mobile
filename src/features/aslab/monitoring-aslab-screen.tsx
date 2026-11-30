import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, EmptyState, SectionHeader, StatusBadge } from '@/components/ui';
import type { RentangFilterWaktu } from '@/lib/laboratorium';

import { useAslabPreview } from './aslab-preview-store';
import { KerangkaTabAslab } from './kerangka-tab-aslab';

const OPSI_RENTANG: { id: RentangFilterWaktu; label: string }[] = [
  { id: 'hari', label: 'Hari Ini' },
  { id: 'minggu', label: 'Minggu Ini' },
  { id: 'bulan', label: 'Bulan Ini' },
];

export function MonitoringAslabScreen() {
  const { sesiList } = useAslabPreview();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('bulan');

  const terfilter = sesiList.filter((s) => s.rentang.includes(rentang));
  const berlangsung = terfilter.filter((s) => s.status === 'dibuka');
  const akanDatang = terfilter.filter((s) => s.status === 'belum-dibuka');
  const riwayat = terfilter.filter((s) => s.status === 'ditutup');

  return (
    <KerangkaTabAslab
      judul="Monitoring Sesi"
      subjudul="Mode Preview (Read-only) · Jadwal & sesi dikelola operasional oleh Asprak"
    >
      <View className="gap-three">
        <View className="flex-row gap-one rounded-lg bg-surfaceMuted p-one">
          {OPSI_RENTANG.map((item) => {
            const aktif = rentang === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityLabel={`Filter monitoring ${item.label}`}
                accessibilityRole="button"
                onPress={() => setRentang(item.id)}
                className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
                  aktif ? 'bg-primary' : ''
                }`}
              >
                <Text
                  className={`text-small font-semibold ${
                    aktif ? 'text-primaryText' : 'text-text'
                  }`}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SectionHeader judul={`Sedang Berlangsung (${berlangsung.length})`} />
        {berlangsung.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Tidak ada sesi praktikum yang sedang dibuka saat ini."
              judul="Belum ada sesi aktif"
            />
          </Card>
        ) : (
          berlangsung.map((sesi) => (
            <Card key={sesi.id} tone="default" className="gap-one">
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-body font-semibold text-text">
                  {sesi.kelasNama}
                </Text>
                <StatusBadge status={sesi.status} />
              </View>
              <Text className="text-small text-textSecondary">
                {sesi.labNama} · {sesi.jamMulai} - {sesi.jamSelesai}
              </Text>
              <Text className="text-caption text-textSecondary">
                Asprak: {sesi.asprakNama} · Presensi {sesi.jumlahHadir}/
                {sesi.jumlahPeserta}
              </Text>
            </Card>
          ))
        )}

        <SectionHeader judul={`Jadwal Akan Datang (${akanDatang.length})`} />
        {akanDatang.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Belum ada jadwal mendatang pada rentang filter ini."
              judul="Tidak ada jadwal mendatang"
            />
          </Card>
        ) : (
          akanDatang.map((sesi) => (
            <Card key={sesi.id} tone="muted" className="gap-one">
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-body font-semibold text-text">
                  {sesi.kelasNama}
                </Text>
                <StatusBadge status={sesi.status} />
              </View>
              <Text className="text-small text-textSecondary">
                {sesi.labNama} · {sesi.hari}, {sesi.tanggal} ({sesi.jamMulai} -{' '}
                {sesi.jamSelesai})
              </Text>
            </Card>
          ))
        )}

        <SectionHeader judul={`Riwayat Kegiatan (${riwayat.length})`} />
        {riwayat.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Belum ada sesi selesai pada rentang filter ini."
              judul="Riwayat kosong"
            />
          </Card>
        ) : (
          riwayat.map((sesi) => (
            <Card key={sesi.id} tone="muted" className="gap-one">
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-body font-semibold text-text">
                  {sesi.kelasNama}
                </Text>
                <StatusBadge status={sesi.status} />
              </View>
              <Text className="text-small text-textSecondary">
                {sesi.labNama} · {sesi.hari}, {sesi.tanggal} ({sesi.jamMulai} -{' '}
                {sesi.jamSelesai})
              </Text>
              <Text className="text-caption text-textSecondary">
                Total hadir: {sesi.jumlahHadir}/{sesi.jumlahPeserta} praktikan
              </Text>
            </Card>
          ))
        )}
      </View>
    </KerangkaTabAslab>
  );
}
