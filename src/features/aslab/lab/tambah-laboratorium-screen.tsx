import { SymbolView } from 'expo-symbols';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { Screen } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type {
  HasilAksiLab,
  InputLaboratorium,
  Laboratorium,
} from '@/lib/laboratorium';

import { FormLaboratorium } from './form-laboratorium';

type TambahLaboratoriumScreenProps = {
  daftarLabReferensi?: Laboratorium[];
  onSimpan: (input: InputLaboratorium) => Promise<HasilAksiLab>;
  onBerhasil: (pesan: string, id?: string) => void;
  onKembali: () => void;
};

export function TambahLaboratoriumScreen({
  daftarLabReferensi,
  onSimpan,
  onBerhasil,
  onKembali,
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
            <Pressable
              accessibilityLabel="Kembali ke daftar laboratorium"
              accessibilityRole="button"
              onPress={onKembali}
              className="min-h-touch flex-row items-center gap-one self-start pb-three pr-two active:opacity-70"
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

            <Text
              accessibilityRole="header"
              className="pb-four pt-one text-title font-bold text-text"
            >
              Tambah Laboratorium
            </Text>

            <FormLaboratorium
              mode="tambah"
              daftarLabReferensi={daftarLabReferensi}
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
