import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  EmptyState,
  Screen,
  SectionHeader,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  LABEL_CAKUPAN_LOKASI,
  type HasilAksiLab,
  type InputLaboratorium,
  type Laboratorium,
} from '@/lib/laboratorium';

import { FormLaboratorium } from './form-laboratorium';

type DetailLaboratoriumScreenProps = {
  lab: Laboratorium | null;
  daftarLabReferensi?: Laboratorium[];
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  pesanAwal?: string;
  onCobaLagi: () => void;
  onSimpan: (input: InputLaboratorium) => Promise<HasilAksiLab>;
  onUbahStatus: (isActive: boolean) => Promise<HasilAksiLab>;
  onHapus?: () => Promise<HasilAksiLab>;
  onBerhasilHapus?: () => void;
  onKembali: () => void;
};

type BarisInfoProps = {
  ikon: { ios: string; android: string; web: string };
  label: string;
  nilai: string;
};

function BarisInfo({ ikon, label, nilai }: BarisInfoProps) {
  const tema = useTheme();

  return (
    <View className="flex-row items-start gap-twoHalf py-one">
      <View className="mt-half">
        <SymbolView
          name={ikon as never}
          size={18}
          tintColor={tema.textSecondary}
        />
      </View>
      <View className="flex-1">
        <Text className="text-caption text-textSecondary">{label}</Text>
        <Text className="mt-half text-body text-text">{nilai}</Text>
      </View>
    </View>
  );
}

export function DetailLaboratoriumScreen({
  lab,
  daftarLabReferensi,
  status,
  pesanGalat,
  pesanAwal,
  onCobaLagi,
  onSimpan,
  onUbahStatus,
  onHapus,
  onBerhasilHapus,
  onKembali,
}: DetailLaboratoriumScreenProps) {
  const tema = useTheme();
  const [modeEdit, setModeEdit] = useState(false);
  const [sheetStatusTerbuka, setSheetStatusTerbuka] = useState(false);
  const [memprosesStatus, setMemprosesStatus] = useState(false);
  const [sheetHapusTerbuka, setSheetHapusTerbuka] = useState(false);
  const [menghapus, setMenghapus] = useState(false);
  const [umpanBalik, setUmpanBalik] = useState<{
    jenis: 'sukses' | 'gagal';
    pesan: string;
  } | null>(pesanAwal ? { jenis: 'sukses', pesan: pesanAwal } : null);

  async function konfirmasiUbahStatus() {
    if (!lab || memprosesStatus) return;

    const targetAktif = !lab.isActive;
    setSheetStatusTerbuka(false);
    setMemprosesStatus(true);
    setUmpanBalik(null);

    try {
      const hasil = await onUbahStatus(targetAktif);
      setUmpanBalik({
        jenis: hasil.ok ? 'sukses' : 'gagal',
        pesan: hasil.pesan,
      });
    } finally {
      setMemprosesStatus(false);
    }
  }

  async function konfirmasiHapus() {
    if (!lab || !onHapus || menghapus) return;

    setSheetHapusTerbuka(false);
    setMenghapus(true);
    setUmpanBalik(null);

    try {
      const hasil = await onHapus();
      if (!hasil.ok) {
        setUmpanBalik({ jenis: 'gagal', pesan: hasil.pesan });
        return;
      }

      onBerhasilHapus?.();
    } finally {
      setMenghapus(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerClassName="px-three pb-five pt-three"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            className="w-full self-center gap-four"
            style={{ maxWidth: MaxContentWidth }}
          >
            <Pressable
              accessibilityLabel="Kembali ke daftar laboratorium"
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
                Daftar Lab
              </Text>
            </Pressable>

            {umpanBalik ? (
              <Banner
                jenis={umpanBalik.jenis}
                pesan={umpanBalik.pesan}
                onTutup={() => setUmpanBalik(null)}
              />
            ) : null}

            {status === 'memuat' ? (
              <Card className="gap-three">
                <Skeleton
                  baris={5}
                  accessibilityLabel="Memuat detail laboratorium"
                />
              </Card>
            ) : status === 'gagal' ? (
              <Card tone="muted">
                <EmptyState
                  tone="gagal"
                  judul="Gagal memuat laboratorium"
                  deskripsi={pesanGalat ?? 'Gagal mengambil data dari Firestore.'}
                  aksi={{ label: 'Coba lagi', onPress: onCobaLagi }}
                />
              </Card>
            ) : !lab ? (
              <Card tone="muted">
                <EmptyState
                  judul="Laboratorium tidak ditemukan"
                  deskripsi="Data laboratorium tidak tersedia."
                  aksi={{ label: 'Kembali', onPress: onKembali }}
                />
              </Card>
            ) : (
              <>
                <View className="gap-two">
                  <View className="flex-row flex-wrap items-center justify-between gap-two">
                    <StatusBadge
                      label={lab.isActive ? 'Aktif' : 'Nonaktif'}
                      tone={lab.isActive ? 'success' : 'neutral'}
                    />
                    <Text className="text-caption font-semibold text-textSecondary">
                      {lab.code}
                    </Text>
                  </View>

                  <Text
                    accessibilityRole="header"
                    className="text-title font-bold text-text"
                  >
                    {lab.name}
                  </Text>
                </View>

                {modeEdit ? (
                  <FormLaboratorium
                    mode="edit"
                    nilaiAwal={lab}
                    daftarLabReferensi={daftarLabReferensi}
                    onSimpan={onSimpan}
                    onBerhasil={(pesan) => {
                      setModeEdit(false);
                      setUmpanBalik({ jenis: 'sukses', pesan });
                    }}
                    onBatal={() => setModeEdit(false)}
                  />
                ) : (
                  <>
                    <Card className="gap-two">
                      <SectionHeader judul="Lokasi dan Koordinat" />

                      <BarisInfo
                        ikon={{
                          ios: 'building.2',
                          android: 'domain',
                          web: 'domain',
                        }}
                        label="Gedung"
                        nilai={
                          lab.floor !== null
                            ? `${lab.building} · Lt. ${lab.floor}`
                            : lab.building
                        }
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'location',
                          android: 'place',
                          web: 'place',
                        }}
                        label="Koordinat"
                        nilai={`${lab.latitude.toFixed(6)}, ${lab.longitude.toFixed(6)}`}
                      />

                      {lab.plusCode && lab.plusCode !== '-' ? (
                        <BarisInfo
                          ikon={{
                            ios: 'map',
                            android: 'map',
                            web: 'map',
                          }}
                          label="Plus Code"
                          nilai={lab.plusCode}
                        />
                      ) : null}
                    </Card>

                    <Card className="gap-two">
                      <SectionHeader judul="Aturan Presensi" />

                      <BarisInfo
                        ikon={{
                          ios: 'scope',
                          android: 'my_location',
                          web: 'my_location',
                        }}
                        label="Cakupan lokasi"
                        nilai={LABEL_CAKUPAN_LOKASI[lab.cakupanLokasi]}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'circle.dashed',
                          android: 'radar',
                          web: 'radar',
                        }}
                        label="Radius presensi"
                        nilai={`${lab.radiusMeters} meter`}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'clock',
                          android: 'schedule',
                          web: 'schedule',
                        }}
                        label="Batas keterlambatan"
                        nilai={`${lab.batasKeterlambatanMenit} menit`}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'timer',
                          android: 'access_time',
                          web: 'access_time',
                        }}
                        label="Jam buka sesi"
                        nilai={`${lab.jamMinimalBukaSesi} – ${lab.jamMaksimalBukaSesi}`}
                      />
                    </Card>

                    <View className="gap-two">
                      <AppButton
                        fullWidth
                        variant="primary"
                        label="Ubah Laboratorium"
                        onPress={() => {
                          setUmpanBalik(null);
                          setModeEdit(true);
                        }}
                      />

                      <AppButton
                        fullWidth
                        variant={lab.isActive ? 'danger' : 'secondary'}
                        label={
                          lab.isActive
                            ? 'Nonaktifkan Laboratorium'
                            : 'Aktifkan Kembali'
                        }
                        loading={memprosesStatus}
                        disabled={memprosesStatus || menghapus}
                        onPress={() => setSheetStatusTerbuka(true)}
                      />

                      {onHapus ? (
                        <AppButton
                          fullWidth
                          variant="ghost"
                          label={menghapus ? 'Memeriksa & Menghapus...' : 'Hapus Laboratorium'}
                          loading={menghapus}
                          disabled={memprosesStatus || menghapus}
                          onPress={() => setSheetHapusTerbuka(true)}
                        />
                      ) : null}
                    </View>
                  </>
                )}

                <BottomSheet
                  visible={sheetStatusTerbuka}
                  onClose={() => setSheetStatusTerbuka(false)}
                  judul={
                    lab.isActive
                      ? 'Nonaktifkan laboratorium?'
                      : 'Aktifkan kembali laboratorium?'
                  }
                  deskripsi={
                    lab.isActive
                      ? 'Lab nonaktif tidak muncul di daftar aktif peta, riwayat data tetap tersimpan.'
                      : 'Lab akan kembali aktif untuk kegiatan praktikum.'
                  }
                  labelKonfirmasi={lab.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  bahaya={lab.isActive}
                  onKonfirmasi={() => void konfirmasiUbahStatus()}
                />

                <BottomSheet
                  visible={sheetHapusTerbuka}
                  onClose={() => setSheetHapusTerbuka(false)}
                  judul="Hapus permanen laboratorium?"
                  deskripsi="Hanya laboratorium yang belum dipakai oleh kelas, sesi, atau tagihan yang dapat dihapus. Tindakan ini tidak dapat dibatalkan."
                  labelKonfirmasi="Hapus"
                  bahaya
                  onKonfirmasi={() => void konfirmasiHapus()}
                />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
