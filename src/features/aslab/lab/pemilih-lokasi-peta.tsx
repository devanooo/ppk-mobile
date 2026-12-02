import * as Location from 'expo-location';
import { SymbolView } from 'expo-symbols';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import type MapViewType from 'react-native-maps';
import type {
  Circle as CircleType,
  MapPressEvent,
  Marker as MarkerType,
  Region,
} from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton, Banner, StatusBadge } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  RADIUS_LAB_BAWAAN,
  RADIUS_LAB_MAX,
  RADIUS_LAB_MIN,
  type Laboratorium,
} from '@/lib/laboratorium';

export type KoordinatPeta = {
  latitude: number;
  longitude: number;
};

const KOORDINAT_AWAL_KAMPUS: KoordinatPeta = {
  latitude: -7.0482375,
  longitude: 110.440765625,
};

const DELTA_PETA_PILIH = 0.0022;
const DELTA_PETA_PRATINJAU = 0.0018;
const TINGGI_PRATINJAU_PETA = 168;

type ModulPetaNative = {
  MapView: typeof MapViewType;
  Circle: typeof CircleType;
  Marker: typeof MarkerType;
  PROVIDER_GOOGLE: string;
};

function muatModulPetaNative(): ModulPetaNative | null {
  if (Platform.OS === 'web') {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const maps = require('react-native-maps');
  return {
    MapView: maps.default,
    Circle: maps.Circle,
    Marker: maps.Marker,
    PROVIDER_GOOGLE: maps.PROVIDER_GOOGLE,
  };
}

function normalisasiRadiusTampil(radiusMeters: number): number {
  if (!Number.isFinite(radiusMeters)) {
    return RADIUS_LAB_BAWAAN;
  }

  return Math.min(RADIUS_LAB_MAX, Math.max(RADIUS_LAB_MIN, Math.round(radiusMeters)));
}

function hexKeRgba(hex: string, alpha: number): string {
  const bersih = hex.replace('#', '');
  if (bersih.length !== 6) {
    return hex;
  }

  const r = Number.parseInt(bersih.slice(0, 2), 16);
  const g = Number.parseInt(bersih.slice(2, 4), 16);
  const b = Number.parseInt(bersih.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) {
    return hex;
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formatKoordinat(koordinat: KoordinatPeta): string {
  return `${koordinat.latitude.toFixed(6)}, ${koordinat.longitude.toFixed(6)}`;
}

type PratinjauPetaLabProps = {
  koordinat: KoordinatPeta | null;
  radiusMeters: number;
  disabled?: boolean;
  onBukaPeta: () => void;
};

export function PratinjauPetaLab({
  koordinat,
  radiusMeters,
  disabled = false,
  onBukaPeta,
}: PratinjauPetaLabProps) {
  const tema = useTheme();
  const modulPeta = useMemo(() => muatModulPetaNative(), []);
  const radiusAktif = normalisasiRadiusTampil(radiusMeters);

  if (!koordinat) {
    return (
      <View className="items-center gap-two rounded-lg border border-border bg-surfaceMuted p-four">
        <View className="min-h-touch min-w-touch items-center justify-center rounded-full bg-backgroundElement">
          <SymbolView
            name={{
              ios: 'mappin.and.ellipse',
              android: 'add_location_alt',
              web: 'add_location_alt',
            }}
            size={24}
            tintColor={tema.primary}
          />
        </View>

        <Text className="text-center text-body font-semibold text-text">
          Belum ada titik lokasi
        </Text>
        <Text className="text-center text-caption text-textSecondary">
          Atur pin di peta untuk menentukan koordinat dan radius presensi lab.
        </Text>

        <View className="mt-one w-full">
          <AppButton
            fullWidth
            label="Pilih Lokasi di Peta"
            disabled={disabled}
            onPress={onBukaPeta}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="gap-twoHalf">
      <Pressable
        accessibilityLabel="Buka peta untuk mengubah pin lokasi laboratorium"
        accessibilityRole="button"
        disabled={disabled}
        onPress={onBukaPeta}
        className="overflow-hidden rounded-lg border border-border bg-surfaceMuted active:opacity-80"
      >
        {modulPeta ? (
          <View
            pointerEvents="none"
            style={{ height: TINGGI_PRATINJAU_PETA }}
          >
            <modulPeta.MapView
              style={{ flex: 1 }}
              provider={
                Platform.OS === 'android'
                  ? (modulPeta.PROVIDER_GOOGLE as never)
                  : undefined
              }
              liteMode={Platform.OS === 'android'}
              region={{
                latitude: koordinat.latitude,
                longitude: koordinat.longitude,
                latitudeDelta: DELTA_PETA_PRATINJAU,
                longitudeDelta: DELTA_PETA_PRATINJAU,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              toolbarEnabled={false}
            >
              <modulPeta.Marker
                coordinate={koordinat}
                pinColor={tema.primary}
              />
              <modulPeta.Circle
                center={koordinat}
                radius={radiusAktif}
                strokeColor={tema.primary}
                fillColor={hexKeRgba(tema.primary, 0.16)}
                strokeWidth={2}
              />
            </modulPeta.MapView>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between gap-two border-t border-border bg-backgroundElement px-three py-twoHalf">
          <View className="flex-1">
            <Text className="text-caption text-textSecondary">
              Koordinat terpilih
            </Text>
            <Text className="mt-half text-body font-medium text-text">
              {formatKoordinat(koordinat)}
            </Text>
          </View>
          <StatusBadge label="Pin terpasang" tone="success" />
        </View>
      </Pressable>

      <AppButton
        fullWidth
        variant="secondary"
        label="Ubah Pin di Peta"
        disabled={disabled}
        onPress={onBukaPeta}
      />
    </View>
  );
}

type ModalPilihLokasiLabProps = {
  visible: boolean;
  koordinatAwal: KoordinatPeta | null;
  radiusMeters: number;
  daftarLabReferensi?: Laboratorium[];
  labIdDikecualikan?: string;
  onPilih: (koordinat: KoordinatPeta) => void;
  onTutup: () => void;
};

export function ModalPilihLokasiLab({
  visible,
  koordinatAwal,
  radiusMeters,
  daftarLabReferensi = [],
  labIdDikecualikan,
  onPilih,
  onTutup,
}: ModalPilihLokasiLabProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onTutup}
    >
      {visible ? (
        <KontenModalPilihLokasiLab
          koordinatAwal={koordinatAwal}
          radiusMeters={radiusMeters}
          daftarLabReferensi={daftarLabReferensi}
          labIdDikecualikan={labIdDikecualikan}
          onPilih={onPilih}
          onTutup={onTutup}
        />
      ) : null}
    </Modal>
  );
}

function KontenModalPilihLokasiLab({
  koordinatAwal,
  radiusMeters,
  daftarLabReferensi = [],
  labIdDikecualikan,
  onPilih,
  onTutup,
}: Omit<ModalPilihLokasiLabProps, 'visible'>) {
  const tema = useTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapViewType | null>(null);
  const modulPeta = useMemo(() => muatModulPetaNative(), []);

  const [titikTengah, setTitikTengah] = useState<KoordinatPeta>(
    koordinatAwal ?? KOORDINAT_AWAL_KAMPUS,
  );
  const [mencariLokasi, setMencariLokasi] = useState(false);
  const [pesanLokasi, setPesanLokasi] = useState<string | null>(null);

  const radiusAktif = normalisasiRadiusTampil(radiusMeters);

  const labReferensi = useMemo(
    () =>
      daftarLabReferensi.filter(
        (lab) =>
          lab.id !== labIdDikecualikan &&
          Number.isFinite(lab.latitude) &&
          Number.isFinite(lab.longitude),
      ),
    [daftarLabReferensi, labIdDikecualikan],
  );

  function pindahKeKoordinat(koordinat: KoordinatPeta) {
    setTitikTengah(koordinat);
    const region: Region = {
      latitude: koordinat.latitude,
      longitude: koordinat.longitude,
      latitudeDelta: DELTA_PETA_PILIH,
      longitudeDelta: DELTA_PETA_PILIH,
    };
    mapRef.current?.animateToRegion(region, 220);
  }

  function tanganiTapPeta(peristiwa: MapPressEvent) {
    const koordinat = peristiwa.nativeEvent.coordinate;
    setPesanLokasi(null);
    pindahKeKoordinat(koordinat);
  }

  async function ambilLokasiSaya() {
    if (mencariLokasi) return;
    setMencariLokasi(true);
    setPesanLokasi(null);

    try {
      const izinSaatIni = await Location.getForegroundPermissionsAsync();
      const izin =
        izinSaatIni.status === 'granted'
          ? izinSaatIni
          : await Location.requestForegroundPermissionsAsync();

      if (izin.status !== 'granted') {
        setPesanLokasi(
          'Izin lokasi ditolak. Geser peta secara manual untuk menempatkan pin.',
        );
        return;
      }

      const layanan = await Location.getProviderStatusAsync();
      if (!layanan.locationServicesEnabled) {
        setPesanLokasi(
          'GPS perangkat belum aktif. Aktifkan lokasi atau geser peta secara manual.',
        );
        return;
      }

      const posisi = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      pindahKeKoordinat({
        latitude: posisi.coords.latitude,
        longitude: posisi.coords.longitude,
      });
    } catch {
      setPesanLokasi(
        'Gagal mengambil lokasi GPS saat ini. Silakan geser peta secara manual.',
      );
    } finally {
      setMencariLokasi(false);
    }
  }

  return (
      <View className="flex-1 bg-background">
        <View
          className="border-b border-border bg-backgroundElement px-three pb-twoHalf"
          style={{ paddingTop: Math.max(insets.top, Spacing.three) }}
        >
          <View className="flex-row items-center gap-two">
            <Pressable
              accessibilityLabel="Tutup peta pemilihan lokasi"
              accessibilityRole="button"
              onPress={onTutup}
              className="min-h-touch min-w-touch items-center justify-center rounded-full bg-surfaceMuted active:opacity-70"
            >
              <SymbolView
                name={{
                  ios: 'xmark',
                  android: 'close',
                  web: 'close',
                }}
                size={20}
                tintColor={tema.text}
              />
            </Pressable>

            <View className="flex-1">
              <Text className="text-subtitle font-bold text-text">
                Atur Pin Lokasi Lab
              </Text>
              <Text className="text-caption text-textSecondary">
                Geser peta atau ketuk titik untuk memindahkan pin
              </Text>
            </View>
          </View>
        </View>

        {pesanLokasi ? (
          <View className="px-three pt-two">
            <Banner
              jenis="gagal"
              pesan={pesanLokasi}
              onTutup={() => setPesanLokasi(null)}
            />
          </View>
        ) : null}

        <View className="relative flex-1">
          {modulPeta ? (
            <modulPeta.MapView
              ref={(ref) => {
                mapRef.current = ref;
              }}
              style={{ flex: 1 }}
              provider={
                Platform.OS === 'android'
                  ? (modulPeta.PROVIDER_GOOGLE as never)
                  : undefined
              }
              initialRegion={{
                latitude: (koordinatAwal ?? KOORDINAT_AWAL_KAMPUS).latitude,
                longitude: (koordinatAwal ?? KOORDINAT_AWAL_KAMPUS).longitude,
                latitudeDelta: DELTA_PETA_PILIH,
                longitudeDelta: DELTA_PETA_PILIH,
              }}
              showsUserLocation
              showsMyLocationButton={false}
              toolbarEnabled={false}
              onPress={tanganiTapPeta}
              onRegionChangeComplete={(region) => {
                setTitikTengah({
                  latitude: region.latitude,
                  longitude: region.longitude,
                });
              }}
            >
              <modulPeta.Circle
                center={titikTengah}
                radius={radiusAktif}
                strokeColor={tema.primary}
                fillColor={hexKeRgba(tema.primary, 0.16)}
                strokeWidth={2}
              />

              {labReferensi.map((lab) => (
                <modulPeta.Marker
                  key={lab.id}
                  coordinate={{
                    latitude: lab.latitude,
                    longitude: lab.longitude,
                  }}
                  title={lab.code}
                  description={lab.name}
                  pinColor={tema.warning}
                />
              ))}
            </modulPeta.MapView>
          ) : (
            <View className="flex-1 items-center justify-center bg-surfaceMuted p-four">
              <Text className="text-center text-body text-textSecondary">
                Peta interaktif tersedia di aplikasi Android dan iOS.
              </Text>
            </View>
          )}

          {modulPeta ? (
            <View
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center"
            >
              <View className="items-center pb-three">
                <View className="rounded-full bg-backgroundElement p-one border border-border">
                  <SymbolView
                    name={{
                      ios: 'mappin.circle.fill',
                      android: 'location_on',
                      web: 'location_on',
                    }}
                    size={32}
                    tintColor={tema.primary}
                  />
                </View>
                <View className="mt-half h-two w-two rounded-full bg-primary" />
              </View>
            </View>
          ) : null}

          {modulPeta ? (
            <Pressable
              accessibilityLabel="Arahkan peta ke lokasi saya saat ini"
              accessibilityRole="button"
              disabled={mencariLokasi}
              onPress={() => void ambilLokasiSaya()}
              className="min-h-touch min-w-touch absolute bottom-three right-three flex-row items-center gap-two rounded-full border border-border bg-backgroundElement px-three py-two active:opacity-80"
            >
              {mencariLokasi ? (
                <ActivityIndicator size="small" color={tema.primary} />
              ) : (
                <SymbolView
                  name={{
                    ios: 'location.fill',
                    android: 'my_location',
                    web: 'my_location',
                  }}
                  size={18}
                  tintColor={tema.primary}
                />
              )}
              <Text className="text-caption font-semibold text-text">
                {mencariLokasi ? 'Mencari...' : 'Lokasi Saya'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View
          className="gap-three border-t border-border bg-backgroundElement px-three pt-three"
          style={{ paddingBottom: Math.max(insets.bottom, Spacing.three) }}
        >
          <View className="flex-row items-start justify-between gap-two">
            <View className="flex-1">
              <Text className="text-caption text-textSecondary">
                Titik pin saat ini
              </Text>
              <Text className="mt-half text-body font-semibold text-text">
                {formatKoordinat(titikTengah)}
              </Text>
              {labReferensi.length > 0 ? (
                <Text className="mt-one text-caption text-textSecondary">
                  {labReferensi.length} lab lain ditampilkan sebagai referensi
                </Text>
              ) : null}
            </View>

            <StatusBadge label={`Radius ${radiusAktif} m`} tone="neutral" />
          </View>

          <AppButton
            fullWidth
            label="Gunakan Lokasi Ini"
            onPress={() => onPilih(titikTengah)}
          />
        </View>
      </View>
  );
}
