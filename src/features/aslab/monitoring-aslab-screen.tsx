import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

export function MonitoringAslabScreen() {
  const tema = useTheme();

  return (
    <KerangkaTabAslab judul="Monitoring">
      <Card tone="muted">
        <EmptyState
          judul="Belum ada aktivitas praktikum"
          deskripsi="Status sesi tiap laboratorium, jadwal berlangsung, dan riwayat kegiatan akan tampil di sini."
          ikon={
            <SymbolView
              name={{
                ios: 'waveform.path.ecg',
                android: 'monitoring',
                web: 'monitoring',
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
