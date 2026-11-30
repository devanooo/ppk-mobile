
import type { GeoPoint, Timestamp } from 'firebase/firestore';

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
  mataKuliahId?: string;
  dibuatPada: Timestamp;
}

// =========================================================
// KELAS
// Collection: kelas/{kelasId}

export interface KelasFirestore {
  nama: string;
  lab: string;
  labId?: string;
  mataKuliahId?: string;
  aslabId?: string;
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

export interface IzinFirestore {
  praktikanId: string;
  alasan: string;
  status: StatusIzinFirestore;

  kategoriAi?: string;
  klasifikasiStatus: StatusKlasifikasiFirestore;

  diprosesPada?: Timestamp;
  dibuatPada: Timestamp;
  diputuskanPada?: Timestamp;
  diputuskanOleh?: string;
}

// =========================================================
// TAGIHAN
// Collection: tagihan/{tagihanId}
// Schema: docs/database/firestore-schema.md bagian 4.8

export type StatusTagihanFirestore = string;

export interface TagihanFirestore {
  praktikanId: string;
  sesiId: string;
  kelasId: string;
  labId: string;
  mataKuliahId: string;
  nominal: number;
  status: StatusTagihanFirestore;
  dibuatPada: Timestamp;
}

// =========================================================
// PEMBAYARAN
// Collection: pembayaran/{pembayaranId}
// Schema: docs/database/firestore-schema.md bagian 4.9

export type StatusPembayaranFirestore = 'pending' | 'success' | 'failed';

export interface PembayaranFirestore {
  tagihanId: string;
  praktikanId: string;
  labId: string;
  nominal: number;
  orderId: string;
  status: StatusPembayaranFirestore;
  dibuatPada: Timestamp;
  dibayarPada: Timestamp | null;
}

// =========================================================
// MATA KULIAH
// Collection: mataKuliah/{mataKuliahId}

export interface MataKuliahFirestore {
  kode: string | null;
  nama: string;
  aslabId: string;
  diperbaruiPada: Timestamp;
}

// =========================================================
// RELASI MATA KULIAH -> LABS
// Subcollection: mataKuliah/{mataKuliahId}/labs/{labId}

export interface MataKuliahLabFirestore {
  labId: string;
  namaLab: string;
  mataKuliahId: string;
}

// =========================================================
// LABS (KONFIGURASI RUANG FISIK)
// Collection: labs/{labId}

export type CakupanLokasiPresensiFirestore =
  | 'dalam-radius'
  | 'bebas-lokasi';

export interface LabKonfigurasiFirestore {
  code?: string;
  name: string;
  building?: string;
  floor?: string | number;
  location?: GeoPoint;
  plusCode?: string;
  radiusMeters?: number;
  cakupanLokasiPresensi?: CakupanLokasiPresensiFirestore;
  batasKeterlambatanMenit?: number;
  jamMinimalBukaSesi?: string;
  jamMaksimalBukaSesi?: string;
  isActive?: boolean;
  roomCenterVerified?: boolean;
  diperbaruiPada?: Timestamp;
}

// =========================================================
// PENUGASAN ASPRAK
// Subcollection: kelas/{kelasId}/penugasanAsprak/{asprakUid}

export type StatusPenugasanAsprakFirestore = 'aktif' | 'nonaktif';

export interface PenugasanAsprakFirestore {
  asprakId: string;
  uid: string;
  kelasId: string;
  status: StatusPenugasanAsprakFirestore;
  urutan: 1 | 2;
  dibuatPada: Timestamp;
  diperbaruiPada?: Timestamp;
  dinonaktifkanPada?: Timestamp;
}
