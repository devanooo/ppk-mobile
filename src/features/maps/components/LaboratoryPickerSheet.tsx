
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gayaBayangan } from '@/components/ui/shadow-style';

import { LABORATORY_OPTIONS } from '../constants/laboratory';
import type { LaboratoryId } from '../types/laboratory';

type LaboratoryPickerSheetProps = {
  selectedLabId: LaboratoryId | null;
  pesan?: string;
  onSelect: (labId: LaboratoryId) => void;
};

export default function LaboratoryPickerSheet({
  selectedLabId,
  pesan,
  onSelect,
}: LaboratoryPickerSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        s.posisiSheet,
        { bottom: insets.bottom + 76 },
      ]}
    >
      <View style={[gayaBayangan, s.sheet]}>
        {/* Handle bar */}
        <View style={s.handleWrap}>
          <View style={s.handle} />
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.judul}>
            Temukan laboratoriummu
          </Text>

          <Text style={s.deskripsi}>
            Pilih laboratorium untuk melihat lokasi dan aktivitas praktikum.
          </Text>

          {/* Grid 2 kolom */}
          <View style={s.grid}>
            {LABORATORY_OPTIONS.map((option) => {
              const terpilih = selectedLabId === option.id;

              return (
                <Pressable
                  key={option.id}
                  accessibilityLabel={`Pilih ${option.label}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: terpilih }}
                  onPress={() => onSelect(option.id)}
                  style={[
                    s.tombol,
                    terpilih ? s.tombolAktif : s.tombolNormal,
                  ]}
                >
                  <Text
                    style={[
                      s.labelTombol,
                      terpilih ? s.labelAktif : s.labelNormal,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {pesan ? (
            <Text style={s.pesan}>
              {pesan}
            </Text>
          ) : null}

          <Text style={s.petunjuk}>
            Ketuk penanda pada peta untuk melihat lokasi dan aktivitas laboratorium.
          </Text>
        </ScrollView>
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
    maxHeight: 320,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingBottom: 8,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 10,
    backgroundColor: '#CBD5E1',
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  judul: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },
  deskripsi: {
    marginTop: 4,
    fontSize: 12,
    color: '#64748B',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  tombol: {
    height: 48,
    minWidth: '45%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 15,
    fontWeight: '600',
  },
  labelNormal: {
    color: '#1E293B',
  },
  labelAktif: {
    color: '#FFFFFF',
  },
  pesan: {
    marginTop: 8,
    fontSize: 12,
    color: '#DC2626',
  },
  petunjuk: {
    marginTop: 12,
    fontSize: 11,
    color: '#64748B',
  },
});

export type { LaboratoryPickerSheetProps };
