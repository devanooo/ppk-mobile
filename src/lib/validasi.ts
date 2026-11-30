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
    return { ok: false, pesan: 'Latitude harus berada di antara -90 hingga 90' };
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { ok: false, pesan: 'Longitude harus berada di antara -180 hingga 180' };
  }

  return { ok: true };
}

export function validasiRadius(radiusMeters: number): HasilValidasi {
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0 || radiusMeters > 5000) {
    return { ok: false, pesan: 'Radius presensi harus antara 1 hingga 5000 meter' };
  }

  return { ok: true };
}

export function validasiBatasKeterlambatan(menit: number): HasilValidasi {
  if (!Number.isInteger(menit) || menit < 0 || menit > 120) {
    return {
      ok: false,
      pesan: 'Batas keterlambatan harus bilangan bulat 0 hingga 120 menit',
    };
  }

  return { ok: true };
}

export function validasiJamSesi(
  jamMulai: string,
  jamSelesai: string,
): HasilValidasi {
  const polaJam = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!polaJam.test(jamMulai.trim()) || !polaJam.test(jamSelesai.trim())) {
    return { ok: false, pesan: 'Format jam harus HH:mm (contoh 08:00)' };
  }

  if (jamMulai.trim() >= jamSelesai.trim()) {
    return { ok: false, pesan: 'Jam minimal harus lebih awal dari jam maksimal' };
  }

  return { ok: true };
}

/**
 * Membentuk nama kelas gabungan `{Nama Matkul} - Kelas {Kode}` agar konsisten
 * di layar Aslab, Asprak, dan Praktikan tanpa duplikasi kata "Kelas".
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
 * Memecah teks CSV (mendukung koma/titik koma dan nilai bertanda kutip)
 * menjadi matriks baris dan kolom.
 */
export function parseCsv(teks: string): string[][] {
  const barisHasil: string[][] = [];
  const teksNormal = teks.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();

  if (!teksNormal) {
    return [];
  }

  const barisPertama = teksNormal.split('\n')[0] ?? '';
  const pemisah =
    barisPertama.includes(';') && !barisPertama.includes(',') ? ';' : ',';

  let barisSaatIni: string[] = [];
  let selSaatIni = '';
  let dalamKutip = false;

  for (let i = 0; i < teksNormal.length; i += 1) {
    const karakter = teksNormal[i];
    const berikut = teksNormal[i + 1];

    if (karakter === '"') {
      if (dalamKutip && berikut === '"') {
        selSaatIni += '"';
        i += 1;
      } else {
        dalamKutip = !dalamKutip;
      }
      continue;
    }

    if (karakter === pemisah && !dalamKutip) {
      barisSaatIni.push(selSaatIni.trim());
      selSaatIni = '';
      continue;
    }

    if (karakter === '\n' && !dalamKutip) {
      barisSaatIni.push(selSaatIni.trim());
      if (barisSaatIni.some((sel) => sel.length > 0)) {
        barisHasil.push(barisSaatIni);
      }
      barisSaatIni = [];
      selSaatIni = '';
      continue;
    }

    selSaatIni += karakter;
  }

  barisSaatIni.push(selSaatIni.trim());
  if (barisSaatIni.some((sel) => sel.length > 0)) {
    barisHasil.push(barisSaatIni);
  }

  return barisHasil;
}
