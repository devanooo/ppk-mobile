import DateTimePicker from '@react-native-community/datetimepicker';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';

import {
  dariTanggalJam,
  jamValid,
  keTanggalJam,
  maskJam,
} from '@/features/asisten/format-edit-sesi';
import { useTheme } from '@/hooks/use-theme';

type FieldJamAslabProps = {
  label: string;
  nilai: string;
  onChange: (jam: string) => void;
  onBuka: () => void;
  aktif: boolean;
  error?: string;
  disabled?: boolean;
};

/**
 * Field pemilih jam terstruktur (HH:mm 24-jam) memakai DateTimePicker di native
 * dan input bermasker strict HH:mm di Web.
 */
export function FieldJamAslab({
  label,
  nilai,
  onChange,
  onBuka,
  aktif,
  error,
  disabled = false,
}: FieldJamAslabProps) {
  const tema = useTheme();
  const [teks, setTeks] = useState(nilai);
  const [fokus, setFokus] = useState(false);

  const garis = error
    ? 'border border-danger'
    : aktif || fokus
      ? 'border border-primary'
      : 'border border-border';

  const pesanGalat =
    error && teks.length > 0 && !nilai
      ? 'Gunakan format 24 jam, mis. 08:00.'
      : error;

  function ubahTeks(masukan: string) {
    const bermasker = maskJam(masukan);
    setTeks(bermasker);
    onChange(jamValid(bermasker) ? bermasker : '');
  }

  return (
    <View>
      <Text className="mb-two text-small font-medium text-text">{label}</Text>

      {Platform.OS === 'web' ? (
        <View>
          <TextInput
            accessibilityHint={pesanGalat ?? 'Gunakan format 24 jam, mis. 08:00'}
            accessibilityLabel={label}
            autoComplete="off"
            className={`min-h-field rounded-md bg-surface pl-twoHalf pr-five text-body text-text ${garis}`}
            editable={!disabled}
            inputMode="numeric"
            maxLength={5}
            onBlur={() => setFokus(false)}
            onChangeText={ubahTeks}
            onFocus={() => setFokus(true)}
            placeholder="Pilih waktu"
            placeholderTextColor={tema.textSecondary}
            value={teks}
          />
          <View
            pointerEvents="none"
            className="absolute inset-y-0 right-twoHalf items-center justify-center"
          >
            <SymbolView
              name={{
                ios: 'clock',
                android: 'schedule',
                web: 'schedule',
              }}
              size={20}
              tintColor={tema.textSecondary}
            />
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel={`${label}, ${nilai || 'belum diisi'}`}
          accessibilityRole="button"
          accessibilityState={{ disabled, expanded: aktif }}
          className={`min-h-field flex-row items-center justify-between gap-two rounded-md bg-surface px-twoHalf ${garis} ${
            disabled ? 'opacity-40' : ''
          }`}
          disabled={disabled}
          onPress={onBuka}
        >
          <Text
            className={
              nilai
                ? 'flex-1 text-body text-text'
                : 'flex-1 text-body text-textSecondary'
            }
          >
            {nilai || 'Pilih waktu'}
          </Text>

          <SymbolView
            name={{
              ios: 'clock',
              android: 'schedule',
              web: 'schedule',
            }}
            size={20}
            tintColor={tema.textSecondary}
          />
        </Pressable>
      )}

      {pesanGalat ? (
        <Text
          accessibilityRole="alert"
          className="mt-one text-caption text-danger"
        >
          {pesanGalat}
        </Text>
      ) : null}
    </View>
  );
}

export function PemilihJamAslab({
  label,
  nilai,
  onPilih,
  onTutup,
}: {
  label: string;
  nilai: string;
  onPilih: (jam: string) => void;
  onTutup: () => void;
}) {
  return (
    <View className="-mx-three mt-two overflow-hidden">
      <DateTimePicker
        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        is24Hour
        mode="time"
        onChange={(peristiwa, waktu) => {
          if (Platform.OS !== 'ios') onTutup();
          if (peristiwa.type === 'set' && waktu) {
            onPilih(dariTanggalJam(waktu));
          }
        }}
        style={{ width: '100%' }}
        value={keTanggalJam(nilai)}
      />

      {Platform.OS === 'ios' ? (
        <Pressable
          accessibilityLabel={`Tutup pemilih ${label}`}
          accessibilityRole="button"
          onPress={onTutup}
          className="min-h-touch items-end justify-center px-three active:opacity-60"
        >
          <Text className="text-small font-semibold text-primary">Selesai</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
