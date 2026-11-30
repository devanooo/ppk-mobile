import { SymbolView } from 'expo-symbols';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { HomeButton, Screen } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { HasilAksiLab, InputLaboratorium } from '@/lib/laboratorium';

import { FormLaboratorium } from './form-laboratorium';

type TambahLaboratoriumScreenProps = {
  onSimpan: (input: InputLaboratorium) => Promise<HasilAksiLab>;
  onBerhasil: (pesan: string, id?: string) => void;
  onKembali: () => void;
  onBeranda: () => void;
};

export function TambahLaboratoriumScreen({
  onSimpan,
  onBerhasil,
  onKembali,
  onBeranda,
}: TambahLaboratoriumScreenProps) {
  const tema = useTheme();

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
            className="w-full self-center"
            style={{ maxWidth: MaxContentWidth }}
          >
            <View className="flex-row items-center justify-between gap-two pb-three">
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

            <View className="pb-four pt-one">
              <Text
                accessibilityRole="header"
                className="text-title font-bold text-text"
              >
                Tambah Laboratorium
              </Text>
              <Text className="mt-one text-small text-textSecondary">
                Isi data lokasi, koordinat, radius validasi presensi, serta aturan keterlambatan laboratorium.
              </Text>
            </View>

            <FormLaboratorium
              mode="tambah"
              onSimpan={onSimpan}
              onBerhasil={onBerhasil}
              onBatal={onKembali}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
