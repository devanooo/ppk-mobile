import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  Card,
  EmptyState,
  SectionHeader,
  StatusBadge,
} from '@/components/ui';
import {
  formatRupiah,
  hitungPraktikanUnik,
  type RentangFilterWaktu,
} from '@/lib/laboratorium';
import type { User } from '@/types';

import { useAslabPreview } from './aslab-preview-store';
import { KerangkaTabAslab } from './kerangka-tab-aslab';

type DashboardAslabScreenProps = {
  user: User;
};

const OPSI_RENTANG: { id: RentangFilterWaktu; label: string }[] = [
  { id: 'hari', label: 'Hari Ini' },
  { id: 'minggu', label: 'Minggu Ini' },
  { id: 'bulan', label: 'Bulan Ini' },
];

export function DashboardAslabScreen({ user }: DashboardAslabScreenProps) {
  const router = useRouter();
  const { ruangLabList, kelasList, sesiList, keuanganList } = useAslabPreview();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('minggu');

  const totalPraktikanUnik = hitungPraktikanUnik(kelasList);
  const sesiTerfilter = sesiList.filter((s) => s.rentang.includes(rentang));
  const keuanganTerfilter = keuanganList.filter((k) =>
    k.rentang.includes(rentang),
  );
  const totalDendaLunas = keuanganTerfilter
    .filter((k) => k.status === 'dibayar')
    .reduce((acc, item) => acc + item.nominal, 0);

  return (
    <KerangkaTabAslab
      judul="Dashboard Aslab"
      subjudul={`Mode Preview · ${user.nama}`}
    >
      <View className="gap-three">
        <View className="flex-row gap-one rounded-lg bg-surfaceMuted p-one">
          {OPSI_RENTANG.map((item) => {
            const aktif = rentang === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityLabel={`Filter ${item.label}`}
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

        <View className="flex-row gap-two">
          <Card tone="muted" className="flex-1 gap-one">
            <Text className="text-caption text-textSecondary">Ruang Lab</Text>
            <Text className="text-title font-bold text-primary">
              {ruangLabList.length}
            </Text>
            <Text className="text-caption text-textSecondary">
              {kelasList.length} kelas aktif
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
            Penerimaan Denda ({OPSI_RENTANG.find((o) => o.id === rentang)?.label})
          </Text>
          <Text className="text-subtitle font-bold text-text">
            {formatRupiah(totalDendaLunas)}
          </Text>
          <Text className="text-caption text-textSecondary">
            {keuanganTerfilter.length} catatan tagihan pada rentang ini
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
          <View className="gap-two">
            {sesiTerfilter.map((sesi) => (
              <Card key={sesi.id} tone="default" className="gap-one">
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
                  Asprak: {sesi.asprakNama} · Hadir {sesi.jumlahHadir}/
                  {sesi.jumlahPeserta}
                </Text>
              </Card>
            ))}
          </View>
        )}
      </View>
    </KerangkaTabAslab>
  );
}
