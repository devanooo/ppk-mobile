// Validasi input bersama untuk PraktikumKU.

export type HasilValidasi = { ok: true } | { ok: false; pesan: string };

export const PANJANG_NIM = 14;

export const PESAN_VALIDASI = {
  nimPraktikan: `NIM praktikan harus ${PANJANG_NIM} digit angka`,
} as const;

export function validasiNim(nilai: string): HasilValidasi {
  if (!new RegExp(`^\\d{${PANJANG_NIM}}$`).test(nilai.trim())) {
    return { ok: false, pesan: PESAN_VALIDASI.nimPraktikan };
  }

  return { ok: true };
}
