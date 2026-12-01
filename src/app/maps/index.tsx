
import { router, useLocalSearchParams } from 'expo-router';

import MapsScreen from '@/features/maps/map-screen';
import { pilihLaboratorium } from '@/features/maps/pemilihan-lab';

import type {
  Laboratory,
  LaboratoryId,
} from '@/features/maps/types/laboratory';

export default function MapsRoute() {
  const { mode, labId } = useLocalSearchParams<{
    mode?: string | string[];
    labId?: string | string[];
  }>();

  const modePilih =
    (Array.isArray(mode) ? mode[0] : mode) === 'select';

  const idLab = Array.isArray(labId) ? labId[0] : labId;

  function pilihLab(lab: Laboratory) {
    pilihLaboratorium(lab);
    router.back();
  }

  return (
    <MapsScreen
      mode={modePilih ? 'select' : 'view'}
      initialLabId={
        !modePilih && idLab
          ? (idLab as LaboratoryId)
          : undefined
      }
      onSelectLocation={modePilih ? pilihLab : undefined}
    />
  );
}
