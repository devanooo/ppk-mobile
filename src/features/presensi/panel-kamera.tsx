
import { CameraView } from 'expo-camera';
import { SymbolView } from 'expo-symbols';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useEffect, useState } from 'react';

import { useTheme } from '@/hooks/use-theme';

type PanelKameraProps = {
  izinDiberikan: boolean;
  memuatIzin: boolean;
  senter: boolean;
  zoom: number;
  onPutarSenter: () => void;
  onTambahZoom: () => void;
  onKurangiZoom: () => void;
  onTerdeteksi: (teks: string) => void;
  terkunci: boolean;
};

function SudutBingkai({
  posisi,
}: {
  posisi: 'kiriAtas' | 'kananAtas' | 'kiriBawah' | 'kananBawah';
}) {
  const tema = useTheme();

  const gaya = {
    kiriAtas: 'left-0 top-0 border-l-2 border-t-2 rounded-tl-md',
    kananAtas: 'right-0 top-0 border-r-2 border-t-2 rounded-tr-md',
    kiriBawah: 'left-0 bottom-0 border-l-2 border-b-2 rounded-bl-md',
    kananBawah: 'right-0 bottom-0 border-r-2 border-b-2 rounded-br-md',
  }[posisi];

  return (
    <View
      pointerEvents="none"
      style={{
        borderColor: tema.textInverse,
        width: 28,
        height: 28,
      }}
      className={`absolute ${gaya}`}
    />
  );
}

export function PanelKamera({
  izinDiberikan,
  memuatIzin,
  senter,
  zoom,
  onPutarSenter,
  onTambahZoom,
  onKurangiZoom,
  onTerdeteksi,
  terkunci,
}: PanelKameraProps) {
  const tema = useTheme();

  const [nilaiAnimasi] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animasi = Animated.loop(
      Animated.sequence([
        Animated.timing(nilaiAnimasi, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(nilaiAnimasi, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    animasi.start();

    return () => {
      animasi.stop();
      nilaiAnimasi.setValue(0);
    };
  }, [nilaiAnimasi]);

  const posisiGaris = nilaiAnimasi.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 100],
  });

  return (
    <View className="w-full overflow-hidden rounded-xl bg-overlay">
      <View
        style={{ width: '100%', aspectRatio: 1 }}
        className="items-center justify-center"
      >
        {izinDiberikan && !memuatIzin ? (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              enableTorch={senter}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={
                terkunci
                  ? undefined
                  : (hasil) => onTerdeteksi(hasil.data)
              }
              zoom={zoom}
            />

            <View
              accessible={false}
              className="absolute inset-0 items-center justify-center"
              pointerEvents="none"
            >
              <View
                style={{
                  width: '68%',
                  aspectRatio: 1,
                  overflow: 'hidden',
                }}
                className="relative"
              >
                <SudutBingkai posisi="kiriAtas" />
                <SudutBingkai posisi="kananAtas" />
                <SudutBingkai posisi="kiriBawah" />
                <SudutBingkai posisi="kananBawah" />

                <Animated.View
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '50%',
                    height: 2,
                    backgroundColor: tema.textInverse,
                    transform: [{ translateY: posisiGaris }],
                  }}
                />
              </View>
            </View>

            <Pressable
              accessibilityLabel={senter ? 'Matikan senter' : 'Nyalakan senter'}
              accessibilityRole="button"
              onPress={onPutarSenter}
              className="absolute right-three top-three h-touch w-touch items-center justify-center rounded-md bg-overlay/40 active:scale-95"
            >
              <SymbolView
                name={
                  senter
                    ? {
                        ios: 'lightbulb.fill',
                        android: 'flashlight_on',
                        web: 'flashlight_on',
                      }
                    : {
                        ios: 'lightbulb.slash',
                        android: 'flashlight_off',
                        web: 'flashlight_off',
                      }
                }
                size={20}
                tintColor={tema.textInverse}
              />
            </Pressable>

            <View className="absolute bottom-three left-0 right-0 items-center">
              <View className="flex-row items-center gap-three">
                <Pressable
                  accessibilityLabel="Kurangi zoom"
                  accessibilityRole="button"
                  onPress={onKurangiZoom}
                  className="h-touch w-touch items-center justify-center rounded-pill bg-overlay/40 active:scale-95"
                >
                  <Text className="text-body font-semibold text-textInverse">−</Text>
                </Pressable>

                <Text className="w-12 text-center text-small font-semibold text-textInverse">
                  {Math.round(zoom * 100)}%
                </Text>

                <Pressable
                  accessibilityLabel="Tambah zoom"
                  accessibilityRole="button"
                  onPress={onTambahZoom}
                  className="h-touch w-touch items-center justify-center rounded-pill bg-overlay/40 active:scale-95"
                >
                  <Text className="text-body font-semibold text-textInverse">+</Text>
                </Pressable>
              </View>

              <Text className="mt-two text-small text-textInverse">
                Tempatkan QR di dalam bingkai
              </Text>
            </View>
          </>
        ) : (
          <View className="items-center px-four">
            <SymbolView
              name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
              size={44}
              tintColor={tema.textInverse}
            />

            <Text className="mt-four text-body font-semibold text-textInverse">
              Akses kamera diperlukan
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

export type { PanelKameraProps };
