import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { User } from '@/types';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

type LabAslabScreenProps = {
  user: User;
};

export function LabAslabScreen({ user }: LabAslabScreenProps) {
  const tema = useTheme();

  return (
    <KerangkaTabAslab
      judul="Laboratorium & Kelas"
      subjudul={`Pengelolaan ruang dan kelas untuk ${user.nama}`}
    >
      <Card tone="muted">
        <EmptyState
          judul="Daftar laboratorium belum tersedia"
          deskripsi="Pengelolaan data laboratorium, kelas, konfigurasi radius lokasi, batas keterlambatan, serta impor massal akan dikelola dari halaman ini."
          ikon={
            <SymbolView
              name={{
                ios: 'building.2',
                android: 'science',
                web: 'science',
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
