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
  HomeButton,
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
  status: 'memuat' | 'siap' | 'gagal';
  pesanGalat?: string;
  pesanAwal?: string;
  onCobaLagi: () => void;
  onSimpan: (input: InputLaboratorium) => Promise<HasilAksiLab>;
  onUbahStatus: (isActive: boolean) => Promise<HasilAksiLab>;
  onKembali: () => void;
  onBeranda: () => void;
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
  status,
  pesanGalat,
  pesanAwal,
  onCobaLagi,
  onSimpan,
  onUbahStatus,
  onKembali,
  onBeranda,
}: DetailLaboratoriumScreenProps) {
  const tema = useTheme();
  const [modeEdit, setModeEdit] = useState(false);
  const [sheetStatusTerbuka, setSheetStatusTerbuka] = useState(false);
  const [memprosesStatus, setMemprosesStatus] = useState(false);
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
            <View className="flex-row items-center justify-between gap-two">
              <Pressable
                accessibilityLabel="Kembali ke daftar laboratorium"
                accessibilityRole="button"
                onPress={onKembali}
                className="min-h-touch flex-row items-center gap-one pr-two active:opacity-70"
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

              <HomeButton onPress={onBeranda} />
            </View>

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
                  deskripsi={
                    pesanGalat ??
                    'Terjadi kendala saat mengambil detail laboratorium dari Firestore.'
                  }
                  aksi={{ label: 'Coba lagi', onPress: onCobaLagi }}
                />
              </Card>
            ) : !lab ? (
              <Card tone="muted">
                <EmptyState
                  judul="Laboratorium tidak ditemukan"
                  deskripsi="Dokumen laboratorium tidak tersedia di Firestore."
                  aksi={{ label: 'Kembali ke daftar', onPress: onKembali }}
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
                      Kode: {lab.code}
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
                      <SectionHeader judul="Informasi Lokasi dan Koordinat" />

                      <BarisInfo
                        ikon={{
                          ios: 'building.2',
                          android: 'domain',
                          web: 'domain',
                        }}
                        label="Gedung dan lantai"
                        nilai={
                          lab.floor !== null
                            ? `${lab.building} (Lantai ${lab.floor})`
                            : lab.building
                        }
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'location',
                          android: 'place',
                          web: 'place',
                        }}
                        label="Koordinat (Latitude, Longitude)"
                        nilai={`${lab.latitude.toFixed(6)}, ${lab.longitude.toFixed(6)}`}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'checkmark.seal',
                          android: 'verified',
                          web: 'verified',
                        }}
                        label="Verifikasi titik ruangan"
                        nilai={
                          lab.roomCenterVerified
                            ? 'Terverifikasi di pusat ruangan'
                            : 'Belum terverifikasi'
                        }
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
                      <SectionHeader judul="Konfigurasi Presensi dan Keterlambatan" />

                      <BarisInfo
                        ikon={{
                          ios: 'scope',
                          android: 'my_location',
                          web: 'my_location',
                        }}
                        label="Cakupan lokasi presensi"
                        nilai={LABEL_CAKUPAN_LOKASI[lab.cakupanLokasi]}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'circle.dashed',
                          android: 'radar',
                          web: 'radar',
                        }}
                        label="Radius validasi presensi"
                        nilai={`${lab.radiusMeters} meter`}
                      />

                      <BarisInfo
                        ikon={{
                          ios: 'clock',
                          android: 'schedule',
                          web: 'schedule',
                        }}
                        label="Batas toleransi keterlambatan"
                        nilai={`${lab.batasKeterlambatanMenit} menit setelah sesi dimulai`}
                      />
                    </Card>

                    <View className="gap-two">
                      <AppButton
                        fullWidth
                        variant="primary"
                        label="Ubah Informasi dan Konfigurasi"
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
                            : 'Aktifkan Kembali Laboratorium'
                        }
                        loading={memprosesStatus}
                        disabled={memprosesStatus}
                        onPress={() => setSheetStatusTerbuka(true)}
                      />
                    </View>
                  </>
                )}

                <BottomSheet
                  visible={sheetStatusTerbuka}
                  onClose={() => setSheetStatusTerbuka(false)}
                  judul={
                    lab.isActive
                      ? 'Nonaktifkan laboratorium ini?'
                      : 'Aktifkan kembali laboratorium ini?'
                  }
                  deskripsi={
                    lab.isActive
                      ? 'Laboratorium nonaktif disembunyikan dari daftar lokasi aktif pada peta, namun seluruh riwayat kelas, sesi, dan tagihan tetap tersimpan.'
                      : 'Laboratorium akan kembali aktif dan dapat dipilih untuk kegiatan praktikum.'
                  }
                  labelKonfirmasi={
                    lab.isActive ? 'Nonaktifkan' : 'Aktifkan'
                  }
                  bahaya={lab.isActive}
                  onKonfirmasi={() => void konfirmasiUbahStatus()}
                />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
