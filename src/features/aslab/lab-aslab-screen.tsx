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
import { type Laboratorium } from '@/lib/laboratorium';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

type ModeHalamanLab = 'ruang' | 'kelas';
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
  const [tabAktif, setTabAktif] = useState<ModeHalamanLab>('ruang');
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
    <KerangkaTabAslab judul="Laboratorium & Kelas">
      <View className="gap-three">
        <View className="flex-row gap-two rounded-lg border border-border bg-surfaceMuted p-one">
          {(
            [
              { id: 'ruang', label: 'Ruang Fisik' },
              { id: 'kelas', label: 'Lab per Matkul' },
            ] as const
          ).map((tab) => {
            const aktif = tabAktif === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityLabel={tab.label}
                accessibilityRole="tab"
                accessibilityState={{ selected: aktif }}
                onPress={() => setTabAktif(tab.id)}
                className={`min-h-touch flex-1 items-center justify-center rounded-md px-two ${
                  aktif
                    ? 'bg-primary'
                    : 'bg-transparent active:bg-backgroundSelected'
                }`}
              >
                <Text
                  className={`text-small font-semibold ${
                    aktif ? 'text-primaryText' : 'text-textSecondary'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tabAktif === 'kelas' ? (
          <Card tone="muted">
            <EmptyState
              judul="Lab per Matkul belum aktif"
              deskripsi="Pengelolaan kelas praktikum per mata kuliah (daftar, tambah tunggal, dan bulk CSV) akan disambungkan pada Tahap 2."
              ikon={
                <SymbolView
                  name={{
                    ios: 'books.vertical',
                    android: 'menu_book',
                    web: 'menu_book',
                  }}
                  size={32}
                  tintColor={tema.primary}
                />
              }
            />
          </Card>
        ) : (
          <>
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
                  <View className="flex-row items-center justify-between gap-two">
                    <Text
                      className="flex-1 text-subtitle font-semibold text-text"
                      numberOfLines={1}
                    >
                      {lab.name}
                    </Text>

                    <StatusBadge
                      label={lab.isActive ? 'Aktif' : 'Nonaktif'}
                      tone={lab.isActive ? 'success' : 'neutral'}
                    />
                  </View>

                  <View className="flex-row items-center gap-two pt-half">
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
                </Card>
              </Pressable>
            ))}
          </View>
        )}
          </>
        )}
      </View>
    </KerangkaTabAslab>
  );
}
