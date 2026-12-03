import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { gayaBayangan } from '@/components/ui/shadow-style';
import { useTheme } from '@/hooks/use-theme';

type PopupTengahAslabProps = {
  visible: boolean;
  judul: string;
  subjudul?: string;
  onClose: () => void;
  nonaktifkanTutup?: boolean;
  ukuran?: 'md' | 'lg';
  children: ReactNode;
};

/**
 * Dialog terpusat di tengah layar untuk form Single Insert dan Bulk Insert Aslab.
 * Menggunakan satu Modal tunggal dengan ScrollView internal dan KeyboardAvoidingView
 * agar nyaman di ponsel, tablet, maupun Web tanpa nested Modal.
 */
export function PopupTengahAslab({
  visible,
  judul,
  subjudul,
  onClose,
  nonaktifkanTutup = false,
  ukuran = 'md',
  children,
}: PopupTengahAslabProps) {
  const tema = useTheme();

  function tanganiTutup() {
    if (!nonaktifkanTutup) {
      onClose();
    }
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={tanganiTutup}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center bg-overlay/50 px-three py-four">
          <Pressable
            accessibilityLabel={`Tutup ${judul}`}
            accessibilityRole="button"
            className="absolute inset-0"
            disabled={nonaktifkanTutup}
            onPress={tanganiTutup}
          />

          <View
            accessibilityViewIsModal
            onAccessibilityEscape={tanganiTutup}
            className={`max-h-sheetMax w-full overflow-hidden rounded-xl border border-border bg-backgroundElement ${
              ukuran === 'lg' ? 'max-w-lg' : 'max-w-md'
            }`}
            style={gayaBayangan}
          >
            <View className="flex-row items-start justify-between gap-two border-b border-border px-four py-three">
              <View className="flex-1">
                <Text className="text-subtitle font-semibold text-text">
                  {judul}
                </Text>
                {subjudul ? (
                  <Text className="mt-one text-caption text-textSecondary">
                    {subjudul}
                  </Text>
                ) : null}
              </View>

              <Pressable
                accessibilityLabel={`Tutup dialog ${judul}`}
                accessibilityRole="button"
                disabled={nonaktifkanTutup}
                onPress={tanganiTutup}
                className={`h-touch w-touch items-center justify-center rounded-pill ${
                  nonaktifkanTutup ? 'opacity-40' : 'active:bg-backgroundSelected'
                }`}
              >
                <SymbolView
                  name={{
                    ios: 'xmark',
                    android: 'close',
                    web: 'close',
                  }}
                  size={18}
                  tintColor={tema.textSecondary}
                />
              </Pressable>
            </View>

            <ScrollView
              bounces={false}
              className="shrink"
              contentContainerClassName="gap-three p-four"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
