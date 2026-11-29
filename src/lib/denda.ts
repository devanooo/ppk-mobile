// Perhitungan keterlambatan presensi untuk modul denda (DVN-01).
//
// Nominal denda dan aturan grace period masih TBD (sprint-4 §13.2), jadi
// keduanya masuk sebagai argumen. Modul ini tidak menyimpan konstanta kebijakan.

export type HasilKeterlambatan =
  | {
      ok: true;
      /** true bila selisih waktu presensi melewati batas + grace period. */
      terlambat: boolean;
      /** Selisih penuh waktu presensi terhadap batas, tanpa dikurangi grace. */
      menitTerlambat: number;
      /** Selisih setelah grace period; 0 bila presensi masih di dalam grace. */
      menitKenaDenda: number;
    }
  | { ok: false; pesan: string };

export const PESAN_DENDA = {
  waktuTidakValid: 'Waktu presensi atau batas waktu sesi tidak valid',
  graceTidakValid: 'Grace period harus berupa angka menit dan tidak negatif',
} as const;

const MENIT = 60_000;

function angkaValid(nilai: number): boolean {
  return Number.isFinite(nilai);
}

/**
 * Menghitung keterlambatan presensi (BR-S4-11).
 *
 * @param waktuPresensi Waktu praktikan tercatat presensi.
 * @param batasWaktu Jam mulai sesi praktikum sebagai batas tepat waktu.
 * @param gracePeriodMenit Toleransi keterlambatan dalam menit, dari konfigurasi.
 */
export function hitungKeterlambatan(
  waktuPresensi: Date,
  batasWaktu: Date,
  gracePeriodMenit: number,
): HasilKeterlambatan {
  const waktu = waktuPresensi?.getTime();
  const batas = batasWaktu?.getTime();

  if (!angkaValid(waktu) || !angkaValid(batas)) {
    return { ok: false, pesan: PESAN_DENDA.waktuTidakValid };
  }

  if (!angkaValid(gracePeriodMenit) || gracePeriodMenit < 0) {
    return { ok: false, pesan: PESAN_DENDA.graceTidakValid };
  }

  const selisihMenit = Math.floor((waktu - batas) / MENIT);
  if (selisihMenit <= 0) {
    return { ok: true, terlambat: false, menitTerlambat: 0, menitKenaDenda: 0 };
  }

  const menitKenaDenda = selisihMenit - gracePeriodMenit;
  if (menitKenaDenda <= 0) {
    return {
      ok: true,
      terlambat: false,
      menitTerlambat: selisihMenit,
      menitKenaDenda: 0,
    };
  }

  return {
    ok: true,
    terlambat: true,
    menitTerlambat: selisihMenit,
    menitKenaDenda,
  };
}
