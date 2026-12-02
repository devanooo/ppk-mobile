// Pemasangan handler klik notifikasi (DVN-24, DVN-25, DVN-27).
//
// Handler dipasang sekali di root melalui `useNotifikasi`, jadi tidak perlu
// mengubah `src/app/_layout.tsx` yang dimiliki programmer lain.
//
// Tiga kondisi aplikasi ditangani:
//   - foreground  : listener `addNotificationResponseReceivedListener`
//   - background  : listener yang sama, dipanggil saat app di-resume
//   - terminated  : `getLastNotificationResponseAsync` saat handler dipasang

import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { tujuanNotifikasi, type ReferensiNotifikasi } from '@/lib/notifikasi-tujuan';

/** Data notifikasi dari Expo; semua nilai datang sebagai string. */
type DataNotifikasi = {
  tipe?: string;
  tagihanId?: string;
  sesiId?: string;
  praktikanId?: string;
};

function referensiDari(data: DataNotifikasi | undefined): ReferensiNotifikasi {
  if (!data || typeof data !== 'object') return {};

  return {
    tagihanId: data.tagihanId,
    sesiId: data.sesiId,
    praktikanId: data.praktikanId,
  };
}

/**
 * Membuka halaman tujuan. Dipisah supaya bisa dipanggil dari handler dan dari
 * pemulihan terminated tanpa menduplikasi logika navigasi.
 *
 * Mengembalikan `false` bila tidak ada tujuan; pemanggil tidak perlu melakukan
 * apa pun dan aplikasi tetap di halaman sekarang.
 */
export function bukaTujuanNotifikasi(data: DataNotifikasi | undefined): boolean {
  const tujuan = tujuanNotifikasi(data?.tipe, referensiDari(data));
  if (!tujuan.ok) return false;

  if (Object.keys(tujuan.params).length > 0) {
    router.push({ pathname: tujuan.path as never, params: tujuan.params });
  } else {
    router.push(tujuan.path as never);
  }

  return true;
}

/**
 * Memasang handler klik untuk kondisi foreground dan background.
 *
 * Web tidak punya notifikasi native, jadi langsung keluar.
 */
export function pasangHandlerKlikNotifikasi(): () => void {
  if (Platform.OS === 'web') return () => {};

  const langganan = Notifications.addNotificationResponseReceivedListener(
    (respons) => {
      // Aplikasi sedang berjalan (foreground atau background).
      bukaTujuanNotifikasi(
        respons.notification.request.content.data as DataNotifikasi,
      );
    },
  );

  return () => langganan.remove();
}

/**
 * Memproses klik notifikasi saat aplikasi dibuka dari kondisi terminated.
 * Dipanggil setelah sesi selesai dipulihkan dan navigator siap.
 */
export async function prosesNotifikasiTerakhir(): Promise<void> {
  if (Platform.OS === 'web') return;

  const respons = await Notifications.getLastNotificationResponseAsync();
  if (!respons) return;

  bukaTujuanNotifikasi(
    respons.notification.request.content.data as DataNotifikasi,
  );
}
