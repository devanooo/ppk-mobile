import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, EmptyState, StatusBadge } from '@/components/ui';
import type { BadgeTone } from '@/components/ui/status-badge';
import {
  formatRupiah,
  type RentangFilterWaktu,
  type StatusKeuanganLab,
} from '@/lib/laboratorium';

import { useAslabPreview } from './aslab-preview-store';
import { KerangkaTabAslab } from './kerangka-tab-aslab';

const OPSI_RENTANG: { id: RentangFilterWaktu; label: string }[] = [
  { id: 'hari', label: 'Hari Ini' },
  { id: 'minggu', label: 'Minggu Ini' },
  { id: 'bulan', label: 'Bulan Ini' },
];

const LABEL_STATUS: Record<
  StatusKeuanganLab,
  { label: string; tone: BadgeTone }
> = {
  dibayar: { label: 'Lunas', tone: 'success' },
  pending: { label: 'Menunggu Bayar', tone: 'warning' },
  'belum-dibayar': { label: 'Belum Dibayar', tone: 'neutral' },
  gagal: { label: 'Gagal', tone: 'danger' },
};

export function KeuanganAslabScreen() {
  const { keuanganList } = useAslabPreview();
  const [rentang, setRentang] = useState<RentangFilterWaktu>('bulan');

  const terfilter = keuanganList.filter((item) =>
    item.rentang.includes(rentang),
  );
  const totalLunas = terfilter
    .filter((item) => item.status === 'dibayar')
    .reduce((acc, item) => acc + item.nominal, 0);

  return (
    <KerangkaTabAslab
      judul="Keuangan Denda"
      subjudul="Mode Preview · Riwayat tagihan & pembayaran denda keterlambatan"
    >
      <View className="gap-three">
        <View className="flex-row gap-one rounded-lg bg-surfaceMuted p-one">
          {OPSI_RENTANG.map((item) => {
            const aktif = rentang === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityLabel={`Filter keuangan ${item.label}`}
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

        <Card tone="muted" className="gap-one">
          <Text className="text-caption text-textSecondary">
            Total Denda Terverifikasi Lunas
          </Text>
          <Text className="text-title font-bold text-primary">
            {formatRupiah(totalLunas)}
          </Text>
          <Text className="text-caption text-textSecondary">
            Sumber data: koleksi bersama tagihan & pembayaran
          </Text>
        </Card>

        {terfilter.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              deskripsi="Belum ada transaksi denda praktikum pada rentang waktu ini."
              judul="Belum ada riwayat keuangan"
            />
          </Card>
        ) : (
          <View className="gap-two">
            {terfilter.map((item) => {
              const infoStatus = LABEL_STATUS[item.status];
              return (
                <Card key={item.id} tone="default" className="gap-one">
                  <View className="flex-row items-center justify-between gap-two">
                    <Text className="flex-1 text-body font-semibold text-text">
                      {item.praktikanNama}
                    </Text>
                    <StatusBadge
                      label={infoStatus.label}
                      tone={infoStatus.tone}
                    />
                  </View>
                  <Text className="text-small font-semibold text-primary">
                    {formatRupiah(item.nominal)} · {item.tagihanId}
                  </Text>
                  <Text className="text-caption text-textSecondary">
                    {item.kelasNama} ({item.labNama}) · NIM {item.praktikanNim}
                  </Text>
                  <Text className="text-caption text-textSecondary">
                    {item.tanggal}
                  </Text>
                </Card>
              );
            })}
          </View>
        )}
      </View>
    </KerangkaTabAslab>
  );
}
