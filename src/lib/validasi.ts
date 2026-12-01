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

const POLA_JAM_HH_MM = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function validasiJamSesi(
  jamMinimal: string,
  jamMaksimal: string,
): HasilValidasi {
  const min = jamMinimal.trim();
  const max = jamMaksimal.trim();

  if (!POLA_JAM_HH_MM.test(min)) {
    return {
      ok: false,
      pesan: 'Jam minimal buka sesi harus berformat HH:mm (contoh: 07:00).',
    };
  }

  if (!POLA_JAM_HH_MM.test(max)) {
    return {
      ok: false,
      pesan: 'Jam maksimal buka sesi harus berformat HH:mm (contoh: 21:00).',
    };
  }

  if (min >= max) {
    return {
      ok: false,
      pesan: 'Jam minimal buka sesi harus lebih awal dari jam maksimal.',
    };
  }

  return { ok: true };
}

/**
 * Membentuk nama kelas praktikum yang konsisten: "{Nama Matkul} - Kelas {Kode}"
 * tanpa menduplikasi kata "Kelas" bila sudah diawali "Kelas ".
 */
export function buatNamaKelasMatkul(
  namaMatkul: string,
  namaKelas: string,
): string {
  const matkulBersih = namaMatkul.trim();
  const kelasBersih = namaKelas.trim();

  if (!matkulBersih || !kelasBersih) {
    return '';
  }

  const labelKelas = /^kelas\s+/i.test(kelasBersih)
    ? kelasBersih
    : `Kelas ${kelasBersih}`;

  return `${matkulBersih} - ${labelKelas}`;
}

/**
 * Mengambil bagian nama/kode kelas dari nama kelas gabungan untuk form edit.
 */
export function ekstrakKodeKelas(
  namaLengkap: string,
  namaMatkul: string,
): string {
  const penuh = namaLengkap.trim();
  const matkul = namaMatkul.trim();

  if (!penuh) return '';
  if (!matkul) return penuh;

  const awalan = `${matkul} - `;
  if (penuh.toLowerCase().startsWith(awalan.toLowerCase())) {
    return penuh.slice(awalan.length).trim();
  }

  return penuh;
}
