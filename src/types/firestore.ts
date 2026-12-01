
import type { Timestamp } from 'firebase/firestore';

export type PeranFirestore = 'praktikan' | 'asprak' | 'aslab';

export type StatusSesiFirestore =
  | 'belum-dibuka'
  | 'dibuka'
  | 'ditutup';

export type StatusIzinFirestore =
  | 'menunggu'
  | 'disetujui'
  | 'ditolak';

export type StatusKlasifikasiFirestore =
  | 'menunggu'
  | 'selesai'
  | 'gagal';

// =========================================================
// USERS
// Collection: users/{uid}

export interface UserFirestore {
  nama: string;
  nomorInduk: string;
  peran: PeranFirestore;
  dibuatPada: Timestamp;
}

// =========================================================
// KELAS
// Collection: kelas/{kelasId}

export interface KelasFirestore {
  nama: string;
  lab: string;
  asistenId: string;
  pesertaIds: string[];
  dibuatPada: Timestamp;
}

// =========================================================
// SESI
// Collection: sesi/{sesiId}

export interface SesiFirestore {
  kelasId: string;
  asistenId: string;
  hari: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  status: StatusSesiFirestore;

  labId?: string;
  labNama?: string;
  labLatitude?: number;
  labLongitude?: number;
  labRadiusMeters?: number;

  dibukaPada?: Timestamp;
  ditutupPada?: Timestamp;
  dibuatPada: Timestamp;
}

// =========================================================
// PRESENSI
// Collection: sesi/{sesiId}/presensi/{uid}

export interface PresensiFirestore {
  praktikanId: string;
  waktu: Timestamp;
}

// =========================================================
// IZIN
// Collection: sesi/{sesiId}/izin/{uid}

export interface HasilAnalisisAiFirestore {
  label: string;
  skor?: number;
  ringkasan?: string;
  model?: string;
  dianalisisPada: Timestamp;
}

export interface IzinFirestore {
  praktikanId: string;
  alasan: string;
  status: StatusIzinFirestore;

  hasilAnalisisAi?: HasilAnalisisAiFirestore;
  klasifikasiStatus: StatusKlasifikasiFirestore;

  dibuatPada: Timestamp;
  diputuskanPada?: Timestamp;
  diputuskanOleh?: string;
}

// =========================================================
// TAGIHAN
// Collection: tagihan/{tagihanId}
// Kontrak Sprint 4 bagian 9.2

export type StatusTagihanFirestore =
  | 'belum-dibayar'
  | 'pending'
  | 'dibayar'
  | 'gagal';

export interface TagihanFirestore {
  praktikanId: string;
  presensiId: string;
  sesiId: string;
  kelasId: string;
  mataKuliahId: string;
  laboratoriumId: string;
  nominal: number;
  alasan: string;
  status: StatusTagihanFirestore;
  dibuatPada: Timestamp;
  diperbaruiPada: Timestamp;
}

// =========================================================
// PEMBAYARAN
// Collection: pembayaran/{pembayaranId}
// Kontrak Sprint 4 bagian 9.2

export type StatusPembayaranFirestore = 'pending' | 'success' | 'failed';

export interface PembayaranFirestore {
  tagihanId: string;
  orderId: string;
  praktikanId: string;
  laboratoriumId: string;
  nominal: number;
  status: StatusPembayaranFirestore;
  metode?: string;
  midtransTransactionId?: string;
  dibuatPada: Timestamp;
  diverifikasiPada?: Timestamp;
}
