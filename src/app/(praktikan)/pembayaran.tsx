// Route riwayat pembayaran Praktikan (DVN-12, DVN-13).
//
// Route file tipis: memanggil hook dan meneruskan props ke layar
// presentational, sesuai AGENTS.md bagian "Layar".

import { router } from 'expo-router';
import { useState } from 'react';

import { PembayaranScreen } from '@/features/denda/pembayaran-screen';
import { usePembayaranPraktikan } from '@/features/denda/use-pembayaran';
import { useSession } from '@/store/session-store';

export default function PembayaranRoute() {
  const { user } = useSession();
  const [kunciMuatUlang, setKunciMuatUlang] = useState(0);

  const hasil = usePembayaranPraktikan(
    undefined,
    user?.peran === 'praktikan' ? user.id : undefined,
  );

  if (!user) return null;

  return (
    <PembayaranScreen
      key={kunciMuatUlang}
      pembayaran={hasil.pembayaran}
      status={hasil.status}
      pesanGalat={hasil.pesanGalat}
      onKembali={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(praktikan)/denda');
        }
      }}
      onCobaLagi={() => setKunciMuatUlang((nilai) => nilai + 1)}
    />
  );
}
