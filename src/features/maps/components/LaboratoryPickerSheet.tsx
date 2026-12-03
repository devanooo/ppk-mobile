import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gayaBayangan } from '@/components/ui/shadow-style';

import type { Laboratory } from '../types/laboratory';

type LaboratoryPickerSheetProps = {
  laboratories: Laboratory[];
  selectedLabId: string | null;
  pesan?: string;
  onSelect: (labId: string) => void;
};

export default function LaboratoryPickerSheet({
  laboratories,
  selectedLabId,
  pesan,
  onSelect,
}: LaboratoryPickerSheetProps) {
  const insets = useSafeAreaInsets();
  const [terbuka, setTerbuka] = useState(false);
  const [kataKunci, setKataKunci] = useState('');

  const terfilter = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();
    if (!cari) return laboratories;

    return laboratories.filter(
      (lab) =>
        lab.name.toLowerCase().includes(cari) ||
        lab.building.toLowerCase().includes(cari) ||
        lab.code.toLowerCase().includes(cari),
    );
  }, [kataKunci, laboratories]);

  return (
    <View style={[s.posisiSheet, { bottom: insets.bottom + 76 }]}>
      <View style={[gayaBayangan, s.sheet]}>
        <Pressable
          accessibilityLabel={
            terbuka
              ? 'Tutup daftar laboratorium'
              : `Buka daftar laboratorium, ${laboratories.length} tersedia`
          }
          accessibilityRole="button"
          accessibilityState={{ expanded: terbuka }}
          onPress={() => setTerbuka((nilai) => !nilai)}
          style={s.headerTombol}
        >
          <View style={{ flex: 1 }}>
            <Text style={s.judul}>
              Daftar Laboratorium ({laboratories.length})
            </Text>
            <Text style={s.deskripsi}>
              {terbuka
                ? 'Pilih lab dari daftar atau ketuk pinpoint di peta.'
                : 'Ketuk pinpoint di peta atau buka daftar lab.'}
            </Text>
          </View>

          <Text style={s.ikonToggle}>{terbuka ? '▾' : '▴'}</Text>
        </Pressable>

        {pesan ? <Text style={s.pesan}>{pesan}</Text> : null}

        {terbuka ? (
          <View style={s.kontenTerbuka}>
            {laboratories.length > 4 ? (
              <TextInput
                accessibilityLabel="Cari laboratorium"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setKataKunci}
                placeholder="Cari nama atau gedung lab..."
                placeholderTextColor="#94A3B8"
                style={s.inputCari}
                value={kataKunci}
              />
            ) : null}

            {terfilter.length === 0 ? (
              <Text style={s.kosong}>
                {laboratories.length === 0
                  ? 'Belum ada laboratorium aktif yang tersedia.'
                  : 'Laboratorium tidak ditemukan.'}
              </Text>
            ) : (
              <ScrollView
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
              >
                <View style={s.grid}>
                  {terfilter.map((lab) => {
                    const terpilih = selectedLabId === lab.id;

                    return (
                      <Pressable
                        key={lab.id}
                        accessibilityLabel={`Pilih ${lab.name}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: terpilih }}
                        onPress={() => onSelect(lab.id)}
                        style={[
                          s.tombol,
                          terpilih ? s.tombolAktif : s.tombolNormal,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[
                            s.labelTombol,
                            terpilih ? s.labelAktif : s.labelNormal,
                          ]}
                        >
                          {lab.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  posisiSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 50,
  },
  sheet: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTombol: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  judul: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  deskripsi: {
    marginTop: 2,
    fontSize: 12,
    color: '#64748B',
  },
  ikonToggle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#192957',
    paddingHorizontal: 6,
  },
  kontenTerbuka: {
    marginTop: 10,
  },
  inputCari: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 10,
  },
  scroll: {
    maxHeight: 168,
  },
  scrollContent: {
    paddingBottom: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tombol: {
    height: 44,
    minWidth: '45%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  tombolNormal: {
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  tombolAktif: {
    borderColor: '#192957',
    backgroundColor: '#192957',
  },
  labelTombol: {
    fontSize: 14,
    fontWeight: '600',
  },
  labelNormal: {
    color: '#1E2957',
  },
  labelAktif: {
    color: '#FFFFFF',
  },
  kosong: {
    paddingVertical: 10,
    fontSize: 13,
    color: '#64748B',
  },
  pesan: {
    marginTop: 6,
    fontSize: 12,
    color: '#DC2626',
  },
});

export type { LaboratoryPickerSheetProps };
