import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gayaBayangan } from '@/components/ui/shadow-style';

import type { Laboratory } from '../types/laboratory';

interface ClusterLabsSheetProps {
  laboratories: Laboratory[];
  selectedLabId: string | null;
  onSelectLab: (lab: Laboratory) => void;
  onClose: () => void;
}

export default function ClusterLabsSheet({
  laboratories,
  selectedLabId,
  onSelectLab,
  onClose,
}: ClusterLabsSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.posisiSheet, { bottom: insets.bottom + 76 }]}>
      <View style={[gayaBayangan, s.sheet]}>
        <View style={s.handleWrap}>
          <View style={s.handle} />
        </View>

        <ScrollView
          style={s.scroll}
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={s.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.judul}>Pilih Laboratorium</Text>
              <Text style={s.deskripsi}>
                Terdapat {laboratories.length} laboratorium di titik lokasi ini.
              </Text>
            </View>

            <Pressable
              accessibilityLabel="Tutup daftar laboratorium"
              accessibilityRole="button"
              onPress={onClose}
              style={s.tombolTutup}
            >
              <Text style={s.ikonTutup}>×</Text>
            </Pressable>
          </View>

          <View style={s.daftar}>
            {laboratories.map((lab) => {
              const terpilih = selectedLabId === lab.id;

              return (
                <Pressable
                  key={lab.id}
                  accessibilityLabel={`Buka ${lab.name}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: terpilih }}
                  onPress={() => onSelectLab(lab)}
                  style={({ pressed }) => [
                    s.item,
                    terpilih && s.itemAktif,
                    pressed && s.itemTekan,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[s.namaLab, terpilih && s.namaLabAktif]}
                    >
                      {lab.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[s.detailLab, terpilih && s.detailLabAktif]}
                    >
                      {lab.building}
                      {lab.floor !== null ? ` · Lantai ${lab.floor}` : ''} ·
                      Radius {lab.radiusMeters} m
                    </Text>
                  </View>

                  <Text style={[s.panah, terpilih && s.namaLabAktif]}>›</Text>
                </Pressable>
              );
            })}
          </View>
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
    zIndex: 55,
  },
  sheet: {
    maxHeight: 340,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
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
  tombolTutup: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
  },
  ikonTutup: {
    fontSize: 22,
    lineHeight: 24,
    color: '#334155',
  },
  daftar: {
    marginTop: 12,
    gap: 8,
  },
  item: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  itemAktif: {
    borderColor: '#192957',
    backgroundColor: '#192957',
  },
  itemTekan: {
    opacity: 0.75,
  },
  namaLab: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  namaLabAktif: {
    color: '#FFFFFF',
  },
  detailLab: {
    marginTop: 2,
    fontSize: 12,
    color: '#64748B',
  },
  detailLabAktif: {
    color: '#CBD5E1',
  },
  panah: {
    fontSize: 22,
    fontWeight: '600',
    color: '#64748B',
  },
});
