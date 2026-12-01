import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

export function DistribusiAslabScreen() {
  const tema = useTheme();

  return (
    <KerangkaTabAslab judul="Distribusi">
      <Card tone="muted">
        <EmptyState
          judul="Belum ada data distribusi"
          deskripsi="Relasi lab dengan mata kuliah, penempatan praktikan, serta penugasan asprak akan dikelola di sini."
          ikon={
            <SymbolView
              name={{
                ios: 'arrow.triangle.branch',
                android: 'alt_route',
                web: 'alt_route',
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
