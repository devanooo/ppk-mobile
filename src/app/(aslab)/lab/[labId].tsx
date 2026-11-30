import { useLocalSearchParams } from 'expo-router';

import { EditRuangLabScreen } from '@/features/aslab/edit-ruang-lab-screen';
import { useSession } from '@/store/session-store';

export default function EditRuangLabRoute() {
  const { user } = useSession();
  const { labId } = useLocalSearchParams<{ labId: string }>();

  if (!user || user.peran !== 'aslab' || !labId) {
    return null;
  }

  return <EditRuangLabScreen labId={labId} />;
}
