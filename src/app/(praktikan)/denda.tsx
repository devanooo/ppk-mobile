// Route daftar denda Praktikan (DVN-11, DVN-25, DVN-30).
//
// Route file tipis: memanggil hook dan meneruskan props ke layar
// presentational, sesuai AGENTS.md bagian "Layar".

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DendaScreen } from '@/features/denda/denda-screen';
import { useTagihanPraktikan } from '@/features/denda/use-tagihan';
import { MenuProfilPraktikan } from '@/features/praktikan/menu-profil';
import { mulaiPembayaran } from '@/lib/pembayaran';
import { useSession } from '@/store/session-store';

export default function DendaRoute() {
  const { user } = useSession();
  const { tagihanId: tagihanTerpilihId } = useLocalSearchParams<{
    tagihanId?: string;
  }>();
  const [kunciMuatUlang, setKunciMuatUlang] = useState(0);
  const [pesanAksi, setPesanAksi] = useState<string | undefined>();
  const [sedangBayarId, setSedangBayarId] = useState<string | undefined>();

  const hasil = useTagihanPraktikan(
    undefined,
    user?.peran === 'praktikan' ? user.id : undefined,
  );

  if (!user) return null;

  return (
    <DendaScreen
      key={kunciMuatUlang}
      tagihan={hasil.tagihan}
      status={hasil.status}
      pesanGalat={hasil.pesanGalat}
      pesanAksi={pesanAksi}
      sedangBayarId={sedangBayarId}
      tagihanTerpilihId={
        typeof tagihanTerpilihId === 'string' ? tagihanTerpilihId : undefined
      }
      profil={<MenuProfilPraktikan />}
      onBukaRiwayat={() => router.push('/(praktikan)/pembayaran' as never)}
      onCobaLagi={() => setKunciMuatUlang((nilai) => nilai + 1)}
      onBayar={(tagihanId) => {
        setPesanAksi(undefined);
        setSedangBayarId(tagihanId);

        // Status akhir dibaca dari Firestore setelah webhook; membuka browser
        // bukan bukti lunas, jadi tidak ada state lokal yang ditandai berhasil.
        void mulaiPembayaran(tagihanId)
          .then((bayar) => {
            if (!bayar.ok) setPesanAksi(bayar.pesan);
          })
          .finally(() => {
            setSedangBayarId(undefined);
          });
      }}
    />
  );
}
