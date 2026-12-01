import { SymbolView } from 'expo-symbols';

import { Card, EmptyState } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

import { KerangkaTabAslab } from './kerangka-tab-aslab';

export function KeuanganAslabScreen() {
  const tema = useTheme();

  return (
    <KerangkaTabAslab judul="Keuangan">
      <Card tone="muted">
        <EmptyState
          judul="Belum ada data keuangan"
          deskripsi="Ringkasan tagihan denda dan riwayat pembayaran praktikum per laboratorium akan tampil di sini."
          ikon={
            <SymbolView
              name={{
                ios: 'banknote',
                android: 'payments',
                web: 'payments',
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
