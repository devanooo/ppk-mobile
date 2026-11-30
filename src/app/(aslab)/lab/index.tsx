import { LabAslabScreen } from '@/features/aslab/lab-aslab-screen';
import { useSession } from '@/store/session-store';

export default function LabAslabRoute() {
  const { user } = useSession();

  if (!user || user.peran !== 'aslab') {
    return null;
  }

  return <LabAslabScreen user={user} />;
}
