import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  Card,
  EmptyState,
  FilterSelect,
  SearchBar,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  LABEL_CAKUPAN_LOKASI,
  type Laboratorium,
} from '@/lib/laboratorium';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

type FilterStatusLab = 'semua' | 'aktif' | 'nonaktif';

const OPSI_STATUS_LAB: { nilai: FilterStatusLab; label: string }[] = [
  { nilai: 'semua', label: 'Semua status' },
  { nilai: 'aktif', label: 'Aktif' },
  { nilai: 'nonaktif', label: 'Nonaktif' },
];

type LabAslabScreenProps = {
  daftarLab: Laboratorium[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  onCobaLagi: () => void;
  onTambahLab: () => void;
  onBukaDetail: (labId: string) => void;
};

export function LabAslabScreen({
  daftarLab,
  status,
  pesanGalat,
  onCobaLagi,
  onTambahLab,
  onBukaDetail,
}: LabAslabScreenProps) {
  const tema = useTheme();
  const [kataKunci, setKataKunci] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatusLab>('semua');

  const terfilter = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();

    return daftarLab.filter((item) => {
      if (filterStatus === 'aktif' && !item.isActive) return false;
      if (filterStatus === 'nonaktif' && item.isActive) return false;

      if (!cari) return true;

      return (
        item.name.toLowerCase().includes(cari) ||
        item.code.toLowerCase().includes(cari) ||
        item.building.toLowerCase().includes(cari)
      );
    });
  }, [daftarLab, filterStatus, kataKunci]);

  return (
    <KerangkaTabAslab judul="Laboratorium">
      <View className="gap-three">
        <AppButton
          fullWidth
          label="Tambah Laboratorium"
          onPress={onTambahLab}
        />

        <View className="gap-two">
          <SearchBar
            nilai={kataKunci}
            onUbah={setKataKunci}
            placeholder="Cari nama, kode, atau gedung"
            accessibilityLabel="Cari laboratorium"
          />

          <View className="flex-row items-center justify-between gap-two">
            <FilterSelect
              label="Status"
              nilai={filterStatus}
              opsi={OPSI_STATUS_LAB}
              tampilkanNilai
              onPilih={(nilai) => setFilterStatus(nilai as FilterStatusLab)}
            />

            {status === 'siap' ? (
              <Text className="text-caption text-textSecondary">
                {terfilter.length} dari {daftarLab.length} lab
              </Text>
            ) : null}
          </View>
        </View>

        {status === 'memuat' ? (
          <View className="gap-twoHalf">
            <Card>
              <Skeleton baris={3} accessibilityLabel="Memuat daftar laboratorium" />
            </Card>
            <Card>
              <Skeleton baris={3} />
            </Card>
          </View>
        ) : status === 'gagal' ? (
          <Card tone="muted">
            <EmptyState
              tone="gagal"
              judul="Gagal memuat laboratorium"
              deskripsi={pesanGalat ?? 'Gagal mengambil data dari Firestore.'}
              aksi={{ label: 'Coba lagi', onPress: onCobaLagi }}
            />
          </Card>
        ) : daftarLab.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              judul="Belum ada laboratorium"
              deskripsi="Tambahkan laboratorium untuk mengatur lokasi dan presensi."
              ikon={
                <SymbolView
                  name={{
                    ios: 'building.2',
                    android: 'science',
                    web: 'science',
                  }}
                  size={32}
                  tintColor={tema.primary}
                />
              }
            />
          </Card>
        ) : terfilter.length === 0 ? (
          <Card tone="muted">
            <EmptyState
              judul="Tidak ditemukan"
              deskripsi="Ubah kata kunci atau filter status."
              aksi={{
                label: 'Reset',
                onPress: () => {
                  setKataKunci('');
                  setFilterStatus('semua');
                },
              }}
            />
          </Card>
        ) : (
          <View className="gap-twoHalf">
            {terfilter.map((lab) => (
              <Pressable
                key={lab.id}
                accessibilityLabel={`Buka detail ${lab.name}`}
                accessibilityRole="button"
                onPress={() => onBukaDetail(lab.id)}
                className="active:opacity-80"
              >
                <Card className="gap-two">
                  <View className="flex-row items-start justify-between gap-two">
                    <View className="flex-1">
                      <Text className="text-subtitle font-semibold text-text">
                        {lab.name}
                      </Text>
                      <Text className="mt-half text-caption font-medium text-textSecondary">
                        {lab.code}
                      </Text>
                    </View>

                    <StatusBadge
                      label={lab.isActive ? 'Aktif' : 'Nonaktif'}
                      tone={lab.isActive ? 'success' : 'neutral'}
                    />
                  </View>

                  <View className="gap-one pt-one">
                    <View className="flex-row items-center gap-two">
                      <SymbolView
                        name={{
                          ios: 'building.2',
                          android: 'domain',
                          web: 'domain',
                        }}
                        size={16}
                        tintColor={tema.textSecondary}
                      />
                      <Text
                        className="flex-1 text-small text-textSecondary"
                        numberOfLines={1}
                      >
                        {lab.floor !== null
                          ? `${lab.building} · Lt. ${lab.floor}`
                          : lab.building}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-two">
                      <SymbolView
                        name={{
                          ios: 'scope',
                          android: 'my_location',
                          web: 'my_location',
                        }}
                        size={16}
                        tintColor={tema.textSecondary}
                      />
                      <Text className="flex-1 text-small text-textSecondary">
                        {lab.radiusMeters} m · {LABEL_CAKUPAN_LOKASI[lab.cakupanLokasi]}
                      </Text>
                    </View>

                    <View className="flex-row items-center gap-two">
                      <SymbolView
                        name={{
                          ios: 'clock',
                          android: 'schedule',
                          web: 'schedule',
                        }}
                        size={16}
                        tintColor={tema.textSecondary}
                      />
                      <Text className="flex-1 text-small text-textSecondary">
                        Batas telat {lab.batasKeterlambatanMenit} menit
                      </Text>
                    </View>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </KerangkaTabAslab>
  );
}
