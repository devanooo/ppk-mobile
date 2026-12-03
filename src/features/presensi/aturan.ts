
/**
 * Aturan validasi presensi (US-07): QR, status sesi, dan radius lokasi.
 *
 * Modul ini sengaja tidak punya impor runtime sama sekali. Parser QR,
 * pemeriksa masa berlaku, dan penghitung jarak disuntikkan pemanggil.
 */

import type { PayloadQr } from '../../lib/qr';
import type { LabPresensi } from './lokasi';

export type AlasanTolak =
  | 'QR_TIDAK_VALID'
  | 'QR_KEDALUWARSA'
  | 'QR_SESI_TIDAK_COCOK'
  | 'SESI_BELUM_DIBUKA'
  | 'SESI_DITUTUP'
  | 'SESI_SUDAH_BERAKHIR'
  | 'LAB_TIDAK_DIKENAL'
  | 'LAB_TANPA_RADIUS'
  | 'LOKASI_TIDAK_TERSEDIA'
  | 'DI_LUAR_RADIUS';

export type StatusSesiPresensi = 'belum-dibuka' | 'dibuka' | 'ditutup';

export type Koordinat = {
  latitude: number;
  longitude: number;
};

export type HasilValidasiPresensi =
  | { ok: true; lab: LabPresensi; jarakMeter: number; qrExp: string }
  | { ok: false; alasan: AlasanTolak; pesan: string };

/** Pesan penolakan, mengikuti tabel penanganan error docs/sprints/sprint-3.md §8.6. */
export const PESAN_TOLAK: Record<AlasanTolak, string> = {
  QR_TIDAK_VALID: 'QR tidak valid',
  QR_KEDALUWARSA: 'QR sudah kedaluwarsa',
  QR_SESI_TIDAK_COCOK: 'QR bukan untuk sesi ini',
  SESI_BELUM_DIBUKA: 'Sesi belum dibuka',
  SESI_DITUTUP: 'Sesi sudah ditutup',
  SESI_SUDAH_BERAKHIR: 'Waktu sesi sudah berakhir',
  LAB_TIDAK_DIKENAL: 'Laboratorium sesi ini belum dikenali',
  LAB_TANPA_RADIUS: 'Radius laboratorium belum tersedia',
  LOKASI_TIDAK_TERSEDIA: 'Lokasi perangkat tidak tersedia',
  DI_LUAR_RADIUS: 'Lokasi kamu di luar radius laboratorium',
};

/**
 * Toleransi akurasi GPS perangkat.
 * Radius laboratorium diukur dari titik pusat ruangan, sedangkan GPS
 * ponsel bisa meleset beberapa meter di dalam gedung.
 */
export const TOLERANSI_RADIUS_METER = 15;

/** Bentuk dependensi yang disuntikkan dari modul lain. */
export type DependensiAturan = {
  bacaQr: (
    teks: string,
  ) => { ok: true; payload: PayloadQr } | { ok: false; pesan: string };

  periksaQr: (
    payload: PayloadQr,
    opsi: { sesiId: string; sekarang: Date },
  ) => { ok: true } | { ok: false; pesan: string };

  pesanQr: {
    formatTidakValid: string;
    versiTidakDidukung: string;
    kedaluwarsa: string;
    sesiTidakCocok: string;
  };

  hitungJarak: (dari: Koordinat, ke: Koordinat) => number;
};

export type InputValidasiPresensi = {
  /** Teks mentah hasil pindai QR. */
  payloadTeks: string;

  /** Status sesi yang diperoleh berdasarkan ID sesi dari QR. */
  statusSesi: StatusSesiPresensi;

  /** True bila jam selesai sesi sudah terlewati. */
  sesiBerakhir?: boolean;

  /** Lab yang sudah dipetakan dari data sesi. */
  lab: LabPresensi | null;

  lokasi: Koordinat | null;
  sekarang?: Date;
};

function tolak(alasan: AlasanTolak): HasilValidasiPresensi {
  return {
    ok: false,
    alasan,
    pesan: PESAN_TOLAK[alasan],
  };
}

/**
 * Urutan pemeriksaan:
 * QR → status sesi → waktu sesi → lab/radius → lokasi perangkat → jarak.
 *
 * ID sesi diambil dari payload QR, sehingga praktikan tidak perlu
 * memilih sesi terlebih dahulu sebelum membuka kamera.
 */
export function validasiPresensi(
  input: InputValidasiPresensi,
  deps: DependensiAturan,
): HasilValidasiPresensi {
  const sekarang = input.sekarang ?? new Date();

  // 1. Periksa format dan isi QR.
  const dibaca = deps.bacaQr(input.payloadTeks);

  if (!dibaca.ok) {
    return tolak('QR_TIDAK_VALID');
  }

  // 2. Periksa versi dan masa berlaku QR.
  // ID sesi berasal dari QR yang berhasil dibaca.
  const diperiksa = deps.periksaQr(dibaca.payload, {
    sesiId: dibaca.payload.sesiId,
    sekarang,
  });

  if (!diperiksa.ok) {
    if (diperiksa.pesan === deps.pesanQr.kedaluwarsa) {
      return tolak('QR_KEDALUWARSA');
    }

    if (diperiksa.pesan === deps.pesanQr.sesiTidakCocok) {
      return tolak('QR_SESI_TIDAK_COCOK');
    }

    return tolak('QR_TIDAK_VALID');
  }

  // 3. Periksa status sesi.
  if (input.statusSesi === 'belum-dibuka') {
    return tolak('SESI_BELUM_DIBUKA');
  }

  if (input.statusSesi === 'ditutup') {
    return tolak('SESI_DITUTUP');
  }

  if (input.sesiBerakhir) {
    return tolak('SESI_SUDAH_BERAKHIR');
  }

  // 4. Periksa data laboratorium.
  if (!input.lab) {
    return tolak('LAB_TIDAK_DIKENAL');
  }

  if (
    !Number.isFinite(input.lab.radiusMeter) ||
    input.lab.radiusMeter <= 0
  ) {
    return tolak('LAB_TANPA_RADIUS');
  }

  // 5. Lab dengan cakupan 'tanpa-batas' tidak mewajibkan pengecekan radius.
  if (input.lab.cakupanLokasi === 'tanpa-batas') {
    const jarakMeter = input.lokasi
      ? deps.hitungJarak(input.lokasi, {
          latitude: input.lab.latitude,
          longitude: input.lab.longitude,
        })
      : 0;

    return {
      ok: true,
      lab: input.lab,
      jarakMeter,
      qrExp: dibaca.payload.exp,
    };
  }

  // 6. Pastikan lokasi perangkat tersedia.
  if (!input.lokasi) {
    return tolak('LOKASI_TIDAK_TERSEDIA');
  }

  // 7. Hitung jarak perangkat ke titik pusat laboratorium.
  const jarakMeter = deps.hitungJarak(input.lokasi, {
    latitude: input.lab.latitude,
    longitude: input.lab.longitude,
  });

  if (
    jarakMeter >
    input.lab.radiusMeter + TOLERANSI_RADIUS_METER
  ) {
    return tolak('DI_LUAR_RADIUS');
  }

  return {
    ok: true,
    lab: input.lab,
    jarakMeter,
    qrExp: dibaca.payload.exp,
  };
}
