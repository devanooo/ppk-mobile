
import React from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppButton } from '@/components/ui';
import { useLaboratories } from './hooks/useLaboratories';
import { LABORATORY_OPTIONS } from './constants/laboratory';

import type { Laboratory, LaboratoryId } from './types/laboratory';

interface MapsScreenProps {
  mode?: 'view' | 'select';
  initialLabId?: LaboratoryId;
  onSelectLocation?: (lab: Laboratory) => void;
}

export default function MapsScreen({
  mode = 'view',
  initialLabId,
  onSelectLocation,
}: MapsScreenProps) {
  const {
    laboratories,
    loading,
    error,
    retry,
  } = useLaboratories();

  const selectedLab =
    laboratories.find((lab) => lab.id === initialLabId) ?? null;

  const handleBack = () => {
    router.back();
  };

  const handleSelect = (lab: Laboratory) => {
    if (mode === 'select') {
      onSelectLocation?.(lab);
      return;
    }

    router.push({
      pathname: '/maps',
      params: { labId: lab.id },
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>

        <Text style={styles.title}>
          {mode === 'select' ? 'Pilih Laboratorium' : 'Peta Laboratorium'}
        </Text>

        <Text style={styles.subtitle}>
          {mode === 'select'
            ? 'Pilih laboratorium yang ingin digunakan.'
            : 'Daftar lokasi laboratorium praktikum.'}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#192957" />
          <Text style={styles.message}>Memuat laboratorium...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.message}>
            Gagal memuat data laboratorium.
          </Text>
          <AppButton
            label="Coba Lagi"
            onPress={retry}
            variant="secondary"
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {selectedLab && (
            <View style={styles.selectedCard}>
              <Text style={styles.selectedTitle}>
                Laboratorium sesi
              </Text>
              <Text style={styles.labName}>{selectedLab.name}</Text>
              <Text style={styles.message}>
                Lokasi laboratorium yang terhubung dengan sesi praktikum.
              </Text>
            </View>
          )}

          {laboratories.map((lab) => {
            const label =
              LABORATORY_OPTIONS.find((item) => item.id === lab.id)?.label ??
              lab.name;

            return (
              <Pressable
                key={lab.id}
                onPress={() => handleSelect(lab)}
                style={styles.card}
              >
                <Text style={styles.labName}>{label}</Text>
                <Text style={styles.message}>
                  Radius presensi: {lab.radiusMeters} meter
                </Text>
                <Text style={styles.action}>
                  {mode === 'select' ? 'Pilih lokasi' : 'Lihat detail'}
                </Text>
              </Pressable>
            );
          })}

          {laboratories.length === 0 && (
            <Text style={styles.message}>
              Belum ada data laboratorium.
            </Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    padding: 20,
    paddingTop: 28,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  backText: {
    color: '#2563EB',
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#192957',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: '#64748B',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    gap: 6,
  },
  selectedCard: {
    padding: 16,
    backgroundColor: '#E8EEF9',
    borderRadius: 14,
    gap: 6,
  },
  selectedTitle: {
    color: '#64748B',
    fontSize: 12,
  },
  labName: {
    color: '#192957',
    fontSize: 16,
    fontWeight: '700',
  },
  message: {
    color: '#64748B',
    fontSize: 13,
  },
  action: {
    marginTop: 6,
    color: '#2563EB',
    fontWeight: '600',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
});
