import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  Screen,
  SearchBar,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ProfilAnggotaKelas } from '@/lib/kelas';
import type { SesiMonitoringAslab } from '@/lib/laboratorium';
import type { PresensiDetail } from '@/lib/presensi';

type StatusKehadiranBaris = 'Hadir' | 'Izin' | 'Tidak hadir' | 'Belum tercatat';

const TONE_KEHADIRAN: Record<
  StatusKehadiranBaris,
  'success' | 'neutral' | 'danger' | 'warning'
> = {
  Hadir: 'success',
  Izin: 'neutral',
  'Tidak hadir': 'danger',
  'Belum tercatat': 'warning',
};

function formatJam(waktu: Date | undefined): string {
  if (!waktu || Number.isNaN(waktu.getTime())) return '';
  const jam = String(waktu.getHours()).padStart(2, '0');
  const menit = String(waktu.getMinutes()).padStart(2, '0');
  return `${jam}:${menit}`;
}

type DetailSesiAslabScreenProps = {
  sesi?: SesiMonitoringAslab;
  statusSesi: 'memuat' | 'siap' | 'gagal';
  pesanGalatSesi?: string;
  onCobaLagiSesi: () => void;
  daftarPeserta: ProfilAnggotaKelas[];
  statusPeserta: 'memuat' | 'siap' | 'gagal';
  pesanGalatPeserta?: string;
  onCobaLagiPeserta: () => void;
  daftarPresensi: PresensiDetail[];
  statusPresensi: 'memuat' | 'siap' | 'gagal';
  pesanGalatPresensi?: string;
  onKembali: () => void;
};

export function DetailSesiAslabScreen({
  sesi,
  statusSesi,
  pesanGalatSesi,
  onCobaLagiSesi,
  daftarPeserta,
  statusPeserta,
  pesanGalatPeserta,
  onCobaLagiPeserta,
  daftarPresensi,
  statusPresensi,
  pesanGalatPresensi,
  onKembali,
}: DetailSesiAslabScreenProps) {
  const tema = useTheme();
  const [kataKunci, setKataKunci] = useState('');

  const barisKehadiran = useMemo(() => {
    const presensiMap = new Map<string, PresensiDetail>();
    for (const item of daftarPresensi) {
      presensiMap.set(item.praktikanId, item);
    }

    const daftarGabung = new Map<
      string,
      { uid: string; nama: string; nomorInduk: string }
    >();
    for (const p of daftarPeserta) {
      daftarGabung.set(p.uid, {
        uid: p.uid,
        nama: p.nama,
        nomorInduk: p.nomorInduk,
      });
    }
    for (const p of daftarPresensi) {
      if (!daftarGabung.has(p.praktikanId)) {
        daftarGabung.set(p.praktikanId, {
          uid: p.praktikanId,
          nama: p.nama,
          nomorInduk: p.nomorInduk,
        });
      }
    }

    return Array.from(daftarGabung.values())
      .map((anggota) => {
        const catatan = presensiMap.get(anggota.uid);
        let status: StatusKehadiranBaris;
        if (catatan?.statusKehadiran === 'excused-absence') {
          status = 'Izin';
        } else if (catatan) {
          status = 'Hadir';
        } else if (sesi?.status === 'ditutup') {
          status = 'Tidak hadir';
        } else {
          status = 'Belum tercatat';
        }

        return {
          ...anggota,
          status,
          jamPresensi:
            status === 'Hadir' ? formatJam(catatan?.waktu) : undefined,
        };
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [daftarPeserta, daftarPresensi, sesi?.status]);

  const ringkasan = useMemo(() => {
    let hadir = 0;
    let izin = 0;
    let lainnya = 0;
    for (const item of barisKehadiran) {
      if (item.status === 'Hadir') hadir += 1;
      else if (item.status === 'Izin') izin += 1;
      else lainnya += 1;
    }
    return { hadir, izin, lainnya };
  }, [barisKehadiran]);

  const barisTersaring = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();
    if (!cari) return barisKehadiran;
    return barisKehadiran.filter(
      (item) =>
        item.nama.toLowerCase().includes(cari) ||
        item.nomorInduk.toLowerCase().includes(cari),
    );
  }, [barisKehadiran, kataKunci]);

  const sedangMemuatDaftar =
    statusPeserta === 'memuat' || statusPresensi === 'memuat';
  const galatDaftar =
    statusPeserta === 'gagal'
      ? pesanGalatPeserta
      : statusPresensi === 'gagal'
        ? pesanGalatPresensi
        : undefined;

  return (
    <Screen edges={['top']} padded={false}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-six"
        keyboardShouldPersistTaps="handled"
      >
        <View
          className="w-full self-center gap-three px-four pt-three"
          style={{ maxWidth: MaxContentWidth }}
        >
          <Pressable
            accessibilityLabel="Kembali"
            accessibilityRole="button"
            onPress={onKembali}
            className="min-h-touch flex-row items-center gap-one self-start pr-two active:opacity-70"
          >
            <SymbolView
              name={{
                ios: 'chevron.left',
                android: 'arrow_back',
                web: 'arrow_back',
              }}
              size={20}
              tintColor={tema.primary}
            />
            <Text className="text-body font-medium text-primary">Kembali</Text>
          </Pressable>

          <Text
            accessibilityRole="header"
            className="text-title font-bold text-text"
          >
            Detail Sesi
          </Text>

          {statusSesi === 'memuat' ? (
            <View className="gap-two">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </View>
          ) : null}

          {statusSesi === 'gagal' ? (
            <Card tone="muted" className="gap-three">
              <Banner
                jenis="gagal"
                pesan={pesanGalatSesi ?? 'Gagal memuat detail sesi.'}
              />
              <AppButton
                accessibilityLabel="Muat ulang detail sesi"
                label="Coba Lagi"
                onPress={onCobaLagiSesi}
                size="sm"
                variant="secondary"
              />
            </Card>
          ) : null}

          {statusSesi === 'siap' && !sesi ? (
            <Card tone="muted">
              <EmptyState
                aksi={{ label: 'Kembali', onPress: onKembali }}
                deskripsi="Data sesi tidak ditemukan atau bukan bagian dari mata kuliah yang Anda kelola."
                judul="Sesi tidak ditemukan"
              />
            </Card>
          ) : null}

          {statusSesi === 'siap' && sesi ? (
            <View className="gap-three">
              <Card tone="default" className="gap-two">
                <View className="flex-row items-center justify-between gap-two">
                  <Text className="flex-1 text-subtitle font-bold text-text">
                    {sesi.kelasNama}
                  </Text>
                  <StatusBadge status={sesi.status} />
                </View>

                <Text className="text-body text-text">{sesi.labNama}</Text>
                <Text className="text-small text-textSecondary">
                  {sesi.hari}, {sesi.tanggal} · {sesi.jamMulai} -{' '}
                  {sesi.jamSelesai}
                </Text>
                <Text className="text-caption text-textSecondary">
                  Asprak: {sesi.asprakNama}
                </Text>
              </Card>

              <View className="flex-row gap-two">
                <Card tone="muted" className="flex-1 items-center gap-one">
                  <Text className="text-caption text-textSecondary">Hadir</Text>
                  <Text className="text-subtitle font-bold text-primary">
                    {ringkasan.hadir}
                  </Text>
                </Card>
                <Card tone="muted" className="flex-1 items-center gap-one">
                  <Text className="text-caption text-textSecondary">Izin</Text>
                  <Text className="text-subtitle font-bold text-text">
                    {ringkasan.izin}
                  </Text>
                </Card>
                <Card tone="muted" className="flex-1 items-center gap-one">
                  <Text className="text-caption text-textSecondary">
                    {sesi.status === 'ditutup' ? 'Tidak Hadir' : 'Belum'}
                  </Text>
                  <Text className="text-subtitle font-bold text-textSecondary">
                    {ringkasan.lainnya}
                  </Text>
                </Card>
              </View>

              <SearchBar
                accessibilityLabel="Cari peserta praktikum"
                nilai={kataKunci}
                onUbah={setKataKunci}
                placeholder="Cari nama atau NIM peserta..."
              />

              {sedangMemuatDaftar ? (
                <View className="gap-two">
                  <Skeleton className="h-16 w-full rounded-lg" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                </View>
              ) : galatDaftar ? (
                <Card tone="muted" className="gap-three">
                  <Banner
                    jenis="gagal"
                    pesan={galatDaftar ?? 'Gagal memuat daftar kehadiran.'}
                  />
                  <AppButton
                    accessibilityLabel="Muat ulang daftar kehadiran"
                    label="Coba Lagi"
                    onPress={onCobaLagiPeserta}
                    size="sm"
                    variant="secondary"
                  />
                </Card>
              ) : barisTersaring.length === 0 ? (
                <Card tone="muted">
                  <EmptyState
                    deskripsi={
                      kataKunci.trim()
                        ? 'Ubah kata kunci pencarian untuk melihat peserta lainnya.'
                        : 'Belum ada praktikan terdaftar di kelas ini.'
                    }
                    judul={
                      kataKunci.trim()
                        ? 'Peserta tidak ditemukan'
                        : 'Belum ada peserta'
                    }
                  />
                </Card>
              ) : (
                <View className="gap-two">
                  {barisTersaring.map((item) => (
                    <Card
                      key={item.uid}
                      tone="muted"
                      className="flex-row items-center justify-between gap-two"
                    >
                      <View className="flex-1">
                        <Text className="text-body font-semibold text-text">
                          {item.nama}
                        </Text>
                        <Text className="text-caption text-textSecondary">
                          {item.nomorInduk}
                          {item.jamPresensi ? ` · ${item.jamPresensi}` : ''}
                        </Text>
                      </View>
                      <StatusBadge
                        label={item.status}
                        tone={TONE_KEHADIRAN[item.status]}
                      />
                    </Card>
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
