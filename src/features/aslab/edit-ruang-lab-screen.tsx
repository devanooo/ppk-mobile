import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  Card,
  EmptyState,
  Screen,
  TextField,
} from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import {
  validasiKonfigurasiRuangLab,
  type CakupanLokasiPresensi,
} from '@/lib/laboratorium';

import { useAslabPreview } from './aslab-preview-store';

type EditRuangLabScreenProps = {
  labId: string;
};

export function EditRuangLabScreen({ labId }: EditRuangLabScreenProps) {
  const router = useRouter();
  const { ruangLabList, perbaruiRuangLab } = useAslabPreview();
  const lab = ruangLabList.find((item) => item.id === labId);

  const [nama, setNama] = useState(lab?.name ?? '');
  const [gedung, setGedung] = useState(lab?.building ?? '');
  const [latitude, setLatitude] = useState(String(lab?.latitude ?? ''));
  const [longitude, setLongitude] = useState(String(lab?.longitude ?? ''));
  const [radius, setRadius] = useState(String(lab?.radiusMeters ?? ''));
  const [cakupanLokasi, setCakupanLokasi] = useState<CakupanLokasiPresensi>(
    lab?.cakupanLokasi ?? 'dalam-radius',
  );
  const [batasTelat, setBatasTelat] = useState(
    String(lab?.batasKeterlambatanMenit ?? '15'),
  );
  const [jamMinimal, setJamMinimal] = useState(
    lab?.jamMinimalBukaSesi ?? '07:00',
  );
  const [jamMaksimal, setJamMaksimal] = useState(
    lab?.jamMaksimalBukaSesi ?? '21:00',
  );
  const [galat, setGalat] = useState<string | null>(null);

  if (!lab) {
    return (
      <Screen>
        <Pressable
          accessibilityLabel="Kembali ke daftar lab"
          accessibilityRole="button"
          onPress={() => router.back()}
          className="min-h-touch justify-center self-start px-two active:opacity-60"
        >
          <Text className="text-body font-semibold text-primary">
            ← Kembali
          </Text>
        </Pressable>
        <EmptyState
          deskripsi="Ruang laboratorium fisik yang dipilih tidak ditemukan."
          judul="Ruang lab tidak ditemukan"
        />
      </Screen>
    );
  }

  function simpan() {
    const latAngka = Number(latitude.replace(',', '.'));
    const lngAngka = Number(longitude.replace(',', '.'));
    const radiusAngka = Number(radius);
    const telatAngka = Number(batasTelat);

    const hasilValidasi = validasiKonfigurasiRuangLab({
      name: nama,
      building: gedung,
      latitude: latAngka,
      longitude: lngAngka,
      radiusMeters: radiusAngka,
      batasKeterlambatanMenit: telatAngka,
      jamMinimalBukaSesi: jamMinimal,
      jamMaksimalBukaSesi: jamMaksimal,
    });

    if (!hasilValidasi.ok) {
      setGalat(hasilValidasi.pesan);
      return;
    }

    const hasil = perbaruiRuangLab(labId, {
      name: nama.trim(),
      building: gedung.trim(),
      latitude: latAngka,
      longitude: lngAngka,
      radiusMeters: radiusAngka,
      cakupanLokasi,
      batasKeterlambatanMenit: telatAngka,
      jamMinimalBukaSesi: jamMinimal.trim(),
      jamMaksimalBukaSesi: jamMaksimal.trim(),
    });

    if (!hasil.ok) {
      setGalat(hasil.pesan);
      return;
    }

    router.back();
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <View
        className="w-full flex-1 self-center"
        style={{ maxWidth: MaxContentWidth }}
      >
        <View className="px-three pt-three pb-two">
          <Pressable
            accessibilityLabel="Kembali ke daftar lab"
            accessibilityRole="button"
            onPress={() => router.back()}
            className="min-h-touch justify-center self-start active:opacity-60"
          >
            <Text className="text-body font-semibold text-primary">
              ← Kembali
            </Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            className="text-title font-bold text-text"
          >
            Konfigurasi {lab.name}
          </Text>
        </View>

        <ScrollView
          contentContainerClassName="gap-three px-three pb-five"
          showsVerticalScrollIndicator={false}
        >
          {galat ? (
            <Banner
              jenis="gagal"
              pesan={galat}
              onTutup={() => setGalat(null)}
            />
          ) : null}

          <Card tone="muted" className="gap-three">
            <Text className="text-subtitle font-semibold text-text">
              Informasi & Lokasi Ruang Fisik
            </Text>

            <TextField
              label="Nama Ruang Laboratorium"
              onChangeText={setNama}
              placeholder="Contoh: Lab AP"
              value={nama}
            />

            <TextField
              label="Lokasi Gedung"
              onChangeText={setGedung}
              placeholder="Contoh: Gedung E"
              value={gedung}
            />

            <View className="flex-row gap-two">
              <TextField
                className="flex-1"
                inputMode="decimal"
                label="Latitude"
                onChangeText={setLatitude}
                placeholder="-7.05182"
                value={latitude}
              />
              <TextField
                className="flex-1"
                inputMode="decimal"
                label="Longitude"
                onChangeText={setLongitude}
                placeholder="110.44012"
                value={longitude}
              />
            </View>

            <TextField
              helper="Jarak maksimal praktikan dapat melakukan presensi dari titik lab"
              inputMode="numeric"
              label="Radius Validasi Presensi (meter)"
              onChangeText={setRadius}
              placeholder="35"
              value={radius}
            />
          </Card>

          <Card tone="muted" className="gap-three">
            <Text className="text-subtitle font-semibold text-text">
              Kebijakan Presensi & Keterlambatan
            </Text>

            <View className="gap-two">
              <Text className="text-caption text-textSecondary">
                Cakupan Lokasi Presensi
              </Text>
              <View className="flex-row gap-two">
                <Pressable
                  accessibilityLabel="Wajib di dalam radius lab"
                  accessibilityRole="button"
                  onPress={() => setCakupanLokasi('dalam-radius')}
                  className={`min-h-touch flex-1 items-center justify-center rounded-md border px-two ${
                    cakupanLokasi === 'dalam-radius'
                      ? 'border-primary bg-primary'
                      : 'border-border bg-backgroundElement'
                  }`}
                >
                  <Text
                    className={`text-small font-medium ${
                      cakupanLokasi === 'dalam-radius'
                        ? 'text-primaryText'
                        : 'text-text'
                    }`}
                  >
                    Wajib Dalam Radius
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityLabel="Bebas lokasi presensi"
                  accessibilityRole="button"
                  onPress={() => setCakupanLokasi('bebas-lokasi')}
                  className={`min-h-touch flex-1 items-center justify-center rounded-md border px-two ${
                    cakupanLokasi === 'bebas-lokasi'
                      ? 'border-primary bg-primary'
                      : 'border-border bg-backgroundElement'
                  }`}
                >
                  <Text
                    className={`text-small font-medium ${
                      cakupanLokasi === 'bebas-lokasi'
                        ? 'text-primaryText'
                        : 'text-text'
                    }`}
                  >
                    Fleksibel / Daring
                  </Text>
                </Pressable>
              </View>
            </View>

            <TextField
              helper="Grace period sebelum sistem mencatat keterlambatan & membuat denda"
              inputMode="numeric"
              label="Batas Keterlambatan (menit)"
              onChangeText={setBatasTelat}
              placeholder="15"
              value={batasTelat}
            />

            <View className="flex-row gap-two">
              <TextField
                className="flex-1"
                label="Jam Minimal Buka Sesi"
                onChangeText={setJamMinimal}
                placeholder="07:00"
                value={jamMinimal}
              />
              <TextField
                className="flex-1"
                label="Jam Maksimal Buka Sesi"
                onChangeText={setJamMaksimal}
                placeholder="21:00"
                value={jamMaksimal}
              />
            </View>
          </Card>

          <AppButton
            accessibilityLabel="Simpan konfigurasi ruang laboratorium"
            fullWidth
            label="Simpan Konfigurasi Lab"
            onPress={simpan}
          />
        </ScrollView>
      </View>
    </Screen>
  );
}
