import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import {
  pasangHandlerKlikNotifikasi,
  prosesNotifikasiTerakhir,
} from '@/features/notifikasi/klik-notifikasi';
import { db } from '@/lib/firebase';
import {
  ambilTokenPerangkat,
  hapusTokenPerangkat,
  mintaIzinNotifikasi,
  siapkanSaluranAndroid,
  simpanTokenPerangkat,
} from '@/lib/notifikasi';

/**
 * Mendaftarkan token Expo Push saat pengguna masuk, dan menghapusnya saat
 * keluar. Izin hanya diminta sekali per sesi login.
 */
export function useNotifikasi(userId: string | null): void {
  const tokenAktif = useRef<string | null>(null);
  const notifikasiAwalDiproses = useRef(false);

  // Handler klik foreground/background dipasang sekali saat mount.
  useEffect(() => pasangHandlerKlikNotifikasi(), []);

  useEffect(() => {
    if (Platform.OS === 'web' || !userId) return;

    if (!notifikasiAwalDiproses.current) {
      notifikasiAwalDiproses.current = true;
      void prosesNotifikasiTerakhir();
    }

    const uid = userId;
    let dibatalkan = false;

    async function daftarkan() {
      await siapkanSaluranAndroid();
      if (dibatalkan) return;

      const diizinkan = await mintaIzinNotifikasi();
      if (!diizinkan || dibatalkan) return;

      const token = await ambilTokenPerangkat();
      if (!token || dibatalkan) return;

      const tersimpan = await simpanTokenPerangkat(db, uid, token);
      if (tersimpan) tokenAktif.current = token.token;
    }

    void daftarkan();

    return () => {
      dibatalkan = true;
    };
  }, [userId]);

  useEffect(() => {
    if (Platform.OS === 'web' || userId) return;

    const token = tokenAktif.current;
    if (!token) return;

    tokenAktif.current = null;
    void hapusTokenPerangkat(db, token);
  }, [userId]);
}
