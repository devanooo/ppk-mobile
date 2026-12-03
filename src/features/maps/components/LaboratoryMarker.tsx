import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

import type { Laboratory } from '../types/laboratory';

interface LaboratoryMarkerProps {
  laboratories: Laboratory[];
  selectedLabId: string | null;
  onPress: (laboratories: Laboratory[]) => void;
}

export default function LaboratoryMarker({
  laboratories,
  selectedLabId,
  onPress,
}: LaboratoryMarkerProps) {
  const utama = laboratories[0];
  if (!utama) return null;

  const isCluster = laboratories.length > 1;
  const selected = laboratories.some((lab) => lab.id === selectedLabId);
  const label = isCluster ? `${laboratories.length} Lab` : utama.name;

  return (
    <Marker
      anchor={{ x: 0.5, y: 1 }}
      coordinate={{
        latitude: utama.location.latitude,
        longitude: utama.location.longitude,
      }}
      onPress={(event) => {
        event.stopPropagation?.();
        onPress(laboratories);
      }}
      tracksViewChanges={selected}
      zIndex={selected ? 1000 : isCluster ? 10 : 1}
    >
      <View collapsable={false} style={styles.wrapper}>
        <View style={[styles.labelPill, selected && styles.labelPillSelected]}>
          <Text
            numberOfLines={1}
            style={[styles.labelText, selected && styles.labelTextSelected]}
          >
            {label}
          </Text>
        </View>

        <View collapsable={false} style={styles.pinContainer}>
          <View style={[styles.pinHead, selected && styles.pinHeadSelected]}>
            {isCluster ? (
              <Text
                style={[
                  styles.clusterCount,
                  selected && styles.clusterCountSelected,
                ]}
              >
                {laboratories.length}
              </Text>
            ) : (
              <View
                style={[styles.pinDot, selected && styles.pinDotSelected]}
              />
            )}
          </View>
          <View style={styles.pinTail} />
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  labelPill: {
    maxWidth: 140,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D5E8',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 3,
    elevation: 3,
  },
  labelPillSelected: {
    backgroundColor: '#192957',
    borderColor: '#192957',
  },
  labelText: {
    color: '#192957',
    fontWeight: '600',
    fontSize: 11,
  },
  labelTextSelected: {
    color: '#FFFFFF',
  },
  pinContainer: {
    alignItems: 'center',
  },
  pinHead: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#192957',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  pinHeadSelected: {
    backgroundColor: '#192957',
    borderColor: '#FFFFFF',
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#192957',
  },
  pinDotSelected: {
    backgroundColor: '#FFFFFF',
  },
  clusterCount: {
    color: '#192957',
    fontWeight: '700',
    fontSize: 13,
  },
  clusterCountSelected: {
    color: '#FFFFFF',
  },
  pinTail: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#192957',
  },
});
