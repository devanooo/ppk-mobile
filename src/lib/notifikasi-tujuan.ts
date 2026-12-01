// Pemetaan notifikasi ke halaman tujuan (DVN-25) dan tampilan Android
// (DVN-28, DVN-29).
//
// Modul murni supaya bisa diperiksa `node src/lib/notifikasi-tujuan.assert.mjs`.
// Handler dan pemasangan ada di `features/notifikasi/use-notifikasi.ts`.
//
// Tipe di sini adalah tipe yang dikirim server. Tujuan halaman mengikuti jenis
// notifikasi: tagihan dan pembayaran ke halaman denda, sesi ke detail jadwal,
// keputusan izin ke halaman izin.

export type ReferensiNotifikasi = {
  sesiId?: string;
  praktikanId?: string;
  tagihanId?: string;
};

export type TujuanNotifikasi =
  | { ok: true; path: string; params: Record<string, string> }
  | { ok: false; pesan: string };

function terisi(nilai: unknown): nilai is string {
  return typeof nilai === 'string' && nilai.trim().length > 0;
}

/**
 * Halaman yang dibuka saat notifikasi diklik.
 *
 * AC DVN-25: "tujuan tidak kosong". Tipe yang tidak dikenal atau referensi yang
 * tidak lengkap tidak memiliki halaman yang masuk akal, jadi dikembalikan
 * penolakan alih-alih membuka halaman kosong.
 */
export function tujuanNotifikasi(
  tipe: string | undefined,
  referensi: ReferensiNotifikasi = {},
): TujuanNotifikasi {
  if (!terisi(tipe)) {
    return { ok: false, pesan: 'Tipe notifikasi tidak ada.' };
  }

  if (tipe === 'tagihan-baru') {
    if (!terisi(referensi.tagihanId)) {
      return { ok: false, pesan: 'Notifikasi tagihan butuh identitas tagihan.' };
    }

    return {
      ok: true,
      path: '/(praktikan)/denda',
      params: { tagihanId: referensi.tagihanId },
    };
  }

  if (tipe === 'pembayaran-berhasil' || tipe === 'pembayaran-gagal') {
    if (!terisi(referensi.tagihanId)) {
      return { ok: false, pesan: 'Notifikasi pembayaran butuh identitas tagihan.' };
    }

    return {
      ok: true,
      path: '/(praktikan)/pembayaran',
      params: { tagihanId: referensi.tagihanId },
    };
  }

  if (tipe === 'sesi-dibuka' || tipe === 'jadwal-berubah') {
    if (!terisi(referensi.sesiId)) {
      return { ok: false, pesan: 'Notifikasi sesi butuh identitas sesi.' };
    }

    return {
      ok: true,
      path: `/(praktikan)/jadwal/${referensi.sesiId}`,
      params: {},
    };
  }

  if (tipe === 'izin-disetujui' || tipe === 'izin-ditolak') {
    return { ok: true, path: '/(praktikan)/izin', params: {} };
  }

  if (tipe === 'izin-diajukan') {
    // Penerima Asprak: halaman daftar izin milik Asprak.
    return { ok: true, path: '/(asisten)/izin', params: {} };
  }

  return { ok: false, pesan: 'Tipe notifikasi tidak dikenal.' };
}

// Warna dari src/constants/tokens.js `primary` (terang), dipakai Android.
const WARNA_PRIMARY = '#172554';

/**
 * Konfigurasi tampilan notifikasi Android (DVN-28, DVN-29).
 *
 * `ikon` adalah ikon kecil di baris status; Android memutihkan alfa-nya, jadi
 * bentuknya harus sederhana. `logo` dipakai untuk gambar besar yang bisa diperluas.
 */
export const KONFIGURASI_NOTIFIKASI_ANDROID = {
  warna: WARNA_PRIMARY,
  ikon: './assets/images/icon.png',
  logo: './assets/images/logo-praktikumku.png',
  saluran: 'praktikum',
} as const;
