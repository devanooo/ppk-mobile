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

export function validasiKoordinat(
  latitude: number,
  longitude: number,
): HasilValidasi {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return {
      ok: false,
      pesan: 'Latitude harus berupa angka antara -90 sampai 90.',
    };
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return {
      ok: false,
      pesan: 'Longitude harus berupa angka antara -180 sampai 180.',
    };
  }

  return { ok: true };
}

export function validasiBilanganBulatRentang(
  nilai: number,
  min: number,
  max: number,
  label: string,
): HasilValidasi {
  if (!Number.isInteger(nilai) || nilai < min || nilai > max) {
    return {
      ok: false,
      pesan: `${label} harus berupa bilangan bulat antara ${min} sampai ${max}.`,
    };
  }

  return { ok: true };
}
