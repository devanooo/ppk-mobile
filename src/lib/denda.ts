/**
 * Aturan denda keterlambatan yang dipakai bersama klien dan backend tepercaya.
 *
 * Modul ini murni: tidak menulis Firestore dan tidak membuat tagihan. Pembuatan
 * tagihan tetap dilakukan backend tepercaya dengan kunci idempotensi dari
 * `kunciIdempotensiTagihan`.
 */

export type KonfigurasiDenda = {
  nominal: number;
  gracePeriodMenit: number;
};

export const KONFIGURASI_DENDA_BAWAAN: KonfigurasiDenda = {
  nominal: 10000,
  gracePeriodMenit: 15,
};

export type StatusKehadiranDenda =
  | 'hadir'
  | 'terlambat'
  | 'excused-absence'
  | 'alpha';

export type HasilPerhitunganDenda = {
  terlambat: boolean;
  menitTerlambat: number;
  nominalDenda: number;
};

export type KonteksPerhitunganDenda = {
  waktuPresensi: Date;
  sesiMulai: Date;
  konfigurasi?: Partial<KonfigurasiDenda>;
  izinDisetujui?: boolean;
  statusKehadiran?: StatusKehadiranDenda;
};

function gabungKonfigurasi(
  konfigurasi?: Partial<KonfigurasiDenda>,
): KonfigurasiDenda {
  return {
    nominal: konfigurasi?.nominal ?? KONFIGURASI_DENDA_BAWAAN.nominal,
    gracePeriodMenit:
      konfigurasi?.gracePeriodMenit ??
      KONFIGURASI_DENDA_BAWAAN.gracePeriodMenit,
  };
}

export function dibebaskanDariDenda({
  izinDisetujui = false,
  statusKehadiran,
}: {
  izinDisetujui?: boolean;
  statusKehadiran?: StatusKehadiranDenda;
}): boolean {
  if (izinDisetujui) return true;

  return statusKehadiran === 'excused-absence' || statusKehadiran === 'alpha';
}

export function hitungDenda({
  waktuPresensi,
  sesiMulai,
  konfigurasi,
  izinDisetujui,
  statusKehadiran,
}: KonteksPerhitunganDenda): HasilPerhitunganDenda {
  const { nominal, gracePeriodMenit } = gabungKonfigurasi(konfigurasi);
  const selisihMs = waktuPresensi.getTime() - sesiMulai.getTime();
  const menitTerlambat = Math.max(0, Math.floor(selisihMs / 60000));

  if (dibebaskanDariDenda({ izinDisetujui, statusKehadiran })) {
    return { terlambat: false, menitTerlambat, nominalDenda: 0 };
  }

  const terlambat = selisihMs > gracePeriodMenit * 60000;

  return {
    terlambat,
    menitTerlambat,
    nominalDenda: terlambat ? nominal : 0,
  };
}

export function kunciIdempotensiTagihan(
  praktikanId: string,
  sesiId: string,
): string {
  return `denda_${sesiId}_${praktikanId}`;
}
