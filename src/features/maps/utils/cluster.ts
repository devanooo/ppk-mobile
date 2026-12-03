import type { Laboratory } from '../types/laboratory';
import { calculateDistance } from './haversine';

export type LabCluster = {
  id: string;
  latitude: number;
  longitude: number;
  laboratories: Laboratory[];
};

const JARAK_TUMPUK_METER = 12;

/**
 * Mengelompokkan laboratorium yang berada pada koordinat sama atau berdekatan
 * agar marker di peta tidak saling menutupi dan tetap bisa dipilih semua.
 */
export function clusterLaboratories(
  laboratories: Laboratory[],
  radiusClusterMeter: number = JARAK_TUMPUK_METER,
): LabCluster[] {
  const clusters: LabCluster[] = [];

  for (const lab of laboratories) {
    const lat = lab.location.latitude;
    const lng = lab.location.longitude;

    const existing = clusters.find(
      (cluster) =>
        calculateDistance(
          { latitude: cluster.latitude, longitude: cluster.longitude },
          { latitude: lat, longitude: lng },
        ) <= radiusClusterMeter,
    );

    if (existing) {
      existing.laboratories.push(lab);
      existing.id = existing.laboratories.map((item) => item.id).join('|');
      continue;
    }

    clusters.push({
      id: lab.id,
      latitude: lat,
      longitude: lng,
      laboratories: [lab],
    });
  }

  return clusters;
}
