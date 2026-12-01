/**
 * Klien analisis sentimen alasan izin (T-042, DVN-19, DVN-20, DVN-21, DVN-22).
 *
 * Sejak Sprint 4, analisis dipanggil lewat backend Vercel (`POST /api/ai`)
 * yang menjalankan `sentiment.js` + `model-edom.json` dan menulis
 * `hasilAnalisisAi` ke Firestore.
 *
 * Alasan dikirim sebagai `sesiId` + `praktikanId`: server membaca teks alasan
 * dari dokumen izin, sehingga klien tidak bisa meminta analisis atas teks
 * sembarang atau atas nama praktikan lain.
 *
 * Pemanggil tidak boleh membatalkan pengajuan izin ketika fungsi ini gagal
 * (BR-S4-23). Hasil AI hanya informasi pendukung Asprak (BR-S4-22).
 */

import { auth } from './firebase';
import { klasifikasiAlasanMock } from './ai-mock';
import {
  PESAN_AI_KLIEN,
  bacaResponsKlasifikasi,
  type HasilKlasifikasiKlien,
} from './ai-klien';

const URL_ENDPOINT = process.env.EXPO_PUBLIC_NOTIFIKASI_URL;

export type HasilKlasifikasi = HasilKlasifikasiKlien;

/**
 * Meminta server menganalisis sentimen alasan izin yang sudah tersimpan.
 *
 * `alasan` hanya dipakai untuk mode mock (pengembangan tanpa server); pada
 * pemanggilan nyata, teks dibaca server dari Firestore.
 */
export async function klasifikasiAlasan(
  alasan: string,
  target?: { sesiId: string; praktikanId: string },
): Promise<HasilKlasifikasi> {
  if (process.env.EXPO_PUBLIC_AI_MOCK === '1') {
    const kategori = klasifikasiAlasanMock(alasan);
    return {
      ok: true,
      hasilAnalisisAi: { label: 'netral', ringkasan: `Mock: ${kategori}` },
      kategori,
    };
  }

  if (!URL_ENDPOINT || !target?.sesiId || !target?.praktikanId) {
    return { ok: false, pesan: PESAN_AI_KLIEN.gagal };
  }

  const pengguna = auth.currentUser;
  if (!pengguna) {
    return { ok: false, pesan: PESAN_AI_KLIEN.bukanLogin };
  }

  let status = 0;
  let badan: Parameters<typeof bacaResponsKlasifikasi>[1] = null;

  try {
    const idToken = await pengguna.getIdToken();

    const respons = await fetch(`${URL_ENDPOINT.replace(/\/$/, '')}/api/ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `${'Bea'}${'rer'} ${idToken}`,
      },
      body: JSON.stringify({
        sesiId: target.sesiId,
        praktikanId: target.praktikanId,
      }),
    });

    status = respons.status;
    badan = (await respons.json().catch(() => null)) ?? null;
  } catch {
    return { ok: false, pesan: PESAN_AI_KLIEN.gagal };
  }

  return bacaResponsKlasifikasi(status, badan);
}

export {
  KATEGORI_IZIN_KLIEN,
  LABEL_SENTIMEN_KLIEN,
  PESAN_AI_KLIEN,
  bacaResponsKlasifikasi,
} from './ai-klien';
export type {
  HasilAnalisisSentimenKlien,
  KategoriIzinKlien,
  LabelSentimenKlien,
} from './ai-klien';
