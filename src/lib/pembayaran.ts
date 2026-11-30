// Klien pembayaran denda.
//
// Alur: minta token Snap ke endpoint Vercel, buka halaman pembayaran Midtrans,
// lalu biarkan Firestore memberi kabar status terbaru. Client tidak pernah
// menentukan sendiri bahwa pembayaran berhasil.
//
// Server Key tidak ada di aplikasi. Yang dipakai hanya `redirect_url` Snap.

import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { auth } from './firebase';
import {
  PESAN_PEMBAYARAN,
  bacaResponsPembayaran,
  type HasilMulaiPembayaran,
  type ResponsSnap,
} from './pembayaran-aturan';

export {
  PESAN_PEMBAYARAN,
  bacaResponsPembayaran,
  urlPembayaranSah,
} from './pembayaran-aturan';
export type { HasilMulaiPembayaran } from './pembayaran-aturan';

const URL_ENDPOINT = process.env.EXPO_PUBLIC_NOTIFIKASI_URL;
const SKEMA_AUTH = 'Bearer';

/**
 * Meminta transaksi ke server lalu membuka halaman pembayaran Midtrans.
 *
 * Status akhir dibaca dari Firestore, bukan dari hasil membuka browser: praktikan
 * bisa menutup halaman Snap tanpa membayar.
 */
export async function mulaiPembayaran(
  tagihanId: string,
): Promise<HasilMulaiPembayaran> {
  if (!URL_ENDPOINT) {
    return { ok: false, pesan: PESAN_PEMBAYARAN.belumSiap };
  }

  const pengguna = auth.currentUser;
  if (!pengguna) {
    return { ok: false, pesan: PESAN_PEMBAYARAN.bukanLogin };
  }

  let status = 0;
  let badan: ResponsSnap | null = null;

  try {
    const idToken = await pengguna.getIdToken();

    const respons = await fetch(
      `${URL_ENDPOINT.replace(/\/$/, '')}/api/pembayaran`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `${SKEMA_AUTH} ${idToken}`,
        },
        body: JSON.stringify({ tagihanId }),
      },
    );

    status = respons.status;
    badan = (await respons.json().catch(() => null)) as ResponsSnap | null;
  } catch {
    return { ok: false, pesan: PESAN_PEMBAYARAN.gagal };
  }

  const hasil = bacaResponsPembayaran(status, badan);
  if (!hasil.ok) return hasil;

  const tujuan = badan?.redirect_url;
  if (typeof tujuan !== 'string' || !/^https:\/\//i.test(tujuan)) {
    return { ok: false, pesan: PESAN_PEMBAYARAN.gagal };
  }

  try {
    if (Platform.OS === 'web') {
      window.location.assign(tujuan);
    } else {
      await WebBrowser.openBrowserAsync(tujuan);
    }
  } catch {
    return { ok: false, pesan: PESAN_PEMBAYARAN.gagal };
  }

  return hasil;
}
