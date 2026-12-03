import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  Screen,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { gayaBayangan } from '@/components/ui/shadow-style';
import { MaxContentWidth } from '@/constants/theme';
import { tanggalPanjang } from '@/features/asisten/format-edit-sesi';
import { useTheme } from '@/hooks/use-theme';
import type { HasilAksi, KelasAslab } from '@/lib/kelas';
import type { SesiFirestore } from '@/lib/sesi';

const BADGE_SESI: Record<
  SesiFirestore['status'],
  { label: string; tone: 'warning' | 'neutral' }
> = {
  dibuka: { label: 'Dibuka', tone: 'warning' },
  'belum-dibuka': { label: 'Belum dibuka', tone: 'neutral' },
  ditutup: { label: 'Ditutup', tone: 'neutral' },
};

type KelolaSesiAslabScreenProps = {
  kelas: KelasAslab | null;
  daftarSesi: SesiFirestore[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  pesanAwal?: string;
  jenisAwal?: 'sukses' | 'gagal';
  onKembali: () => void;
  onCobaLagi: () => void;
  onTambahSesi: () => void;
  onEditSesi: (sesiId: string) => void;
  onHapusSesi: (sesiId: string) => Promise<HasilAksi>;
  onTutupPesanAwal?: () => void;
};

export function KelolaSesiAslabScreen({
  kelas,
  daftarSesi,
  status,
  pesanGalat,
  pesanAwal,
  jenisAwal = 'sukses',
  onKembali,
  onCobaLagi,
  onTambahSesi,
  onEditSesi,
  onHapusSesi,
  onTutupPesanAwal,
}: KelolaSesiAslabScreenProps) {
  const tema = useTheme();
  const [sesiDihapus, setSesiDihapus] = useState<SesiFirestore | null>(null);
  const [menghapus, setMenghapus] = useState(false);
  const [umpanBalikLokal, setUmpanBalikLokal] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(null);

  const umpanBalik =
    umpanBalikLokal ??
    (pesanAwal ? { jenis: jenisAwal, pesan: pesanAwal } : null);

  function tutupUmpanBalik() {
    setUmpanBalikLokal(null);
    if (pesanAwal) {
      onTutupPesanAwal?.();
    }
  }

  function bukaTambahSesi() {
    tutupUmpanBalik();
    onTambahSesi();
  }

  function bukaEditSesi(sesiId: string) {
    tutupUmpanBalik();
    onEditSesi(sesiId);
  }

  async function konfirmasiHapus() {
    if (!sesiDihapus || menghapus) return;

    setMenghapus(true);
    const hasil = await onHapusSesi(sesiDihapus.id);
    setMenghapus(false);

    if (pesanAwal) {
      onTutupPesanAwal?.();
    }
    setUmpanBalikLokal({
      jenis: hasil.ok ? 'sukses' : 'gagal',
      pesan: hasil.pesan,
    });
    setSesiDihapus(null);
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <ScrollView
        contentContainerClassName="px-three pb-five pt-three"
        showsVerticalScrollIndicator={false}
      >
        <View
          className="w-full self-center gap-three"
          style={{ maxWidth: MaxContentWidth }}
        >
          <Pressable
            accessibilityLabel="Kembali ke daftar kelas"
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
            <Text className="text-body font-medium text-primary">
              Daftar Kelas
            </Text>
          </Pressable>

          <View>
            <Text
              accessibilityRole="header"
              className="text-title font-bold text-text"
            >
              Kelola Sesi
            </Text>
            {kelas ? (
              <Text className="mt-one text-small text-textSecondary">
                {kelas.nama} · {kelas.lab}
              </Text>
            ) : null}
          </View>

          {umpanBalik ? (
            <Banner
              jenis={umpanBalik.jenis}
              pesan={umpanBalik.pesan}
              onTutup={tutupUmpanBalik}
            />
          ) : null}

          <AppButton
            accessibilityLabel="Tambah sesi praktikum baru"
            disabled={!kelas}
            fullWidth
            label="Tambah Sesi"
            onPress={bukaTambahSesi}
          />

          {status === 'memuat' ? (
            <View className="gap-twoHalf">
              <Card>
                <Skeleton accessibilityLabel="Memuat daftar sesi" baris={3} />
              </Card>
              <Card>
                <Skeleton baris={3} />
              </Card>
            </View>
          ) : status === 'gagal' ? (
            <Card tone="muted">
              <EmptyState
                aksi={{ label: 'Coba lagi', onPress: onCobaLagi }}
                deskripsi={pesanGalat ?? 'Gagal mengambil daftar sesi.'}
                judul="Gagal memuat sesi"
                tone="gagal"
              />
            </Card>
          ) : !kelas ? (
            <Card tone="muted">
              <EmptyState
                aksi={{ label: 'Kembali', onPress: onKembali }}
                deskripsi="Kelas tidak ditemukan atau sudah dihapus."
                judul="Kelas tidak ditemukan"
              />
            </Card>
          ) : daftarSesi.length === 0 ? (
            <Card tone="muted">
              <EmptyState
                deskripsi="Belum ada jadwal sesi untuk kelas ini."
                judul="Belum ada sesi"
                ikon={
                  <SymbolView
                    name={{
                      ios: 'calendar.badge.plus',
                      android: 'event',
                      web: 'event',
                    }}
                    size={32}
                    tintColor={tema.primary}
                  />
                }
              />
            </Card>
          ) : (
            <View className="gap-twoHalf">
              {daftarSesi.map((sesi) => {
                const bisaDiubah = sesi.status === 'belum-dibuka';
                const badge = BADGE_SESI[sesi.status];
                const sedangHapus = menghapus && sesiDihapus?.id === sesi.id;

                return (
                  <Card key={sesi.id} tone="muted">
                    <View className="flex-row items-start justify-between gap-two">
                      <Text className="flex-1 text-subtitle font-semibold text-text">
                        {tanggalPanjang(sesi.tanggal)}
                      </Text>

                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </View>

                    <Text className="mt-one text-small text-textSecondary">
                      {sesi.jamMulai}–{sesi.jamSelesai} ·{' '}
                      {sesi.labNama ?? kelas.lab}
                    </Text>

                    <View className="mt-three flex-row gap-two">
                      <AppButton
                        accessibilityLabel={`Edit sesi ${tanggalPanjang(sesi.tanggal)}`}
                        className="flex-1"
                        disabled={!bisaDiubah || sedangHapus}
                        label="Edit"
                        onPress={() => bukaEditSesi(sesi.id)}
                        size="sm"
                        variant="secondary"
                      />

                      <AppButton
                        accessibilityLabel={`Hapus sesi ${tanggalPanjang(sesi.tanggal)}`}
                        className={`flex-1 rounded-pill border ${
                          !bisaDiubah || sedangHapus
                            ? 'border-danger/40'
                            : 'border-danger'
                        }`}
                        disabled={!bisaDiubah || sedangHapus}
                        label={sedangHapus ? 'Menghapus...' : 'Hapus'}
                        onPress={() => setSesiDihapus(sesi)}
                        size="sm"
                        variant="danger"
                      />
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!menghapus) setSesiDihapus(null);
        }}
        statusBarTranslucent
        transparent
        visible={sesiDihapus !== null}
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
          <Pressable
            accessibilityLabel="Tutup konfirmasi hapus sesi"
            accessibilityRole="button"
            className="absolute inset-0"
            onPress={() => {
              if (!menghapus) setSesiDihapus(null);
            }}
          />

          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
            style={gayaBayangan}
          >
            <Text className="text-subtitle font-semibold text-text">
              Hapus Sesi?
            </Text>
            <Text className="text-small text-textSecondary">
              Sesi hanya dapat dihapus jika belum dibuka dan belum memiliki data
              presensi atau pengajuan izin.
            </Text>

            <View className="flex-row gap-two pt-one">
              <AppButton
                accessibilityLabel="Batal hapus sesi"
                className="flex-1"
                disabled={menghapus}
                label="Batal"
                onPress={() => setSesiDihapus(null)}
                variant="secondary"
              />
              <AppButton
                accessibilityLabel="Konfirmasi hapus sesi"
                className="flex-1"
                disabled={menghapus}
                label={menghapus ? 'Menghapus...' : 'Hapus'}
                onPress={konfirmasiHapus}
                variant="dangerFilled"
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
