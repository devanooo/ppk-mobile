// Route daftar denda Praktikan (DVN-11).
//
// Route file tipis: memanggil hook dan meneruskan props ke layar
// presentational, sesuai AGENTS.md bagian "Layar".

import { useState } from 'react';

import { DendaScreen } from '@/features/denda/denda-screen';
import { useTagihanPraktikan } from '@/features/denda/use-tagihan';
import { MenuProfilPraktikan } from '@/features/praktikan/menu-profil';
import { mulaiPembayaran } from '@/lib/pembayaran';
import { useSession } from '@/store/session-store';

export default function DendaRoute() {
  const { user } = useSession();
  const [kunciMuatUlang, setKunciMuatUlang] = useState(0);
  const [pesanAksi, setPesanAksi] = useState<string | undefined>();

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
      profil={<MenuProfilPraktikan />}
      onCobaLagi={() => setKunciMuatUlang((nilai) => nilai + 1)}
      onBayar={(tagihanId) => {
        setPesanAksi(undefined);

        // Status akhir dibaca dari Firestore setelah webhook; membuka browser
        // bukan bukti lunas, jadi tidak ada state lokal yang ditandai berhasil.
        void mulaiPembayaran(tagihanId).then((bayar) => {
          if (!bayar.ok) setPesanAksi(bayar.pesan);
        });
      }}
    />
  );
}