import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { User } from '@/types';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

type AnggotaAslabScreenProps = {
  user: User;
};

export function AnggotaAslabScreen({ user }: AnggotaAslabScreenProps) {
  const tema = useTheme();

  return (
    <KerangkaTabAslab
      judul="Anggota Laboratorium"
      subjudul={`Distribusi praktikan dan asprak oleh ${user.nama}`}
    >
      <Card tone="muted">
        <EmptyState
          judul="Daftar anggota belum tersedia"
          deskripsi="Impor massal praktikan dan asprak, review data hasil unggahan, serta perpindahan anggota antarlaboratorium akan dikelola dari halaman ini."
          ikon={
            <SymbolView
              name={{
                ios: 'person.2',
                android: 'groups',
                web: 'groups',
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
