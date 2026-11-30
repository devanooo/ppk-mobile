import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { User } from '@/types';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

type DashboardAslabScreenProps = {
  user: User;
};

export function DashboardAslabScreen({ user }: DashboardAslabScreenProps) {
  const tema = useTheme();

  return (
    <KerangkaTabAslab
      judul="Dashboard Aslab"
      subjudul={`Masuk sebagai ${user.nama}`}
    >
      <Card tone="muted">
        <EmptyState
          judul="Ringkasan laboratorium belum dimuat"
          deskripsi="Pemantauan jumlah laboratorium, jadwal kegiatan berlangsung, dan riwayat keuangan denda akan tampil di halaman ini."
          ikon={
            <SymbolView
              name={{
                ios: 'square.grid.2x2',
                android: 'dashboard',
                web: 'dashboard',
              }}
              size={32}
              tintColor={tema.primary}
            />
          }
        />
      </Card>
    </KerangkaTabAslab>
  );
}
