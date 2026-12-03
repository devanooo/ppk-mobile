import {
  GeoPoint,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';

import { KONFIGURASI_DENDA_BAWAAN } from '@/lib/denda';
import {
  mataKuliahLabConverter,
  sesiConverter,
  tagihanConverter,
  userConverter,
} from '@/lib/konversi';
import { alasanTagihan, tanggalTagihan } from '@/lib/tagihan';
import {
  OPSI_RENTANG_WAKTU,
  adalahHariSama,
  apakahDalamRentangWaktu,
  formatLabelRentangPatokan,
  geserTanggalPatokan,
  hitungPraktikanUnik,
  validasiBilanganBulatRentang,
  validasiJamSesi,
  validasiKoordinat,
  type HasilValidasi,
  type RentangFilterWaktu,
} from '@/lib/validasi';
import type { StatusSesi } from '@/types';
import type { StatusTagihanFirestore } from '@/types/firestore';

export {
  OPSI_RENTANG_WAKTU,
  adalahHariSama,
  apakahDalamRentangWaktu,
  formatLabelRentangPatokan,
  geserTanggalPatokan,
  hitungPraktikanUnik,
  type RentangFilterWaktu,
};

export const KOLEKSI_LABS = 'labs';

export const RADIUS_LAB_MIN = 10;
export const RADIUS_LAB_MAX = 1000;
export const RADIUS_LAB_BAWAAN = 30;

export const BATAS_TERLAMBAT_MIN = 0;
export const BATAS_TERLAMBAT_MAX = 120;
export const BATAS_KETERLAMBATAN_BAWAAN =
  KONFIGURASI_DENDA_BAWAAN.gracePeriodMenit;

export const JAM_MINIMAL_BUKA_SESI_BAWAAN = '07:00';
export const JAM_MAKSIMAL_BUKA_SESI_BAWAAN = '21:00';

export type CakupanLokasiLab =
  | 'radius-lab'
  | 'area-gedung'
  | 'tanpa-batas';

export const CAKUPAN_LOKASI_BAWAAN: CakupanLokasiLab = 'radius-lab';

export const LABEL_CAKUPAN_LOKASI: Record<CakupanLokasiLab, string> = {
  'radius-lab': 'Dalam radius lab',
  'area-gedung': 'Area gedung',
  'tanpa-batas': 'Tanpa batas lokasi',
};

export const OPSI_CAKUPAN_LOKASI: {
  nilai: CakupanLokasiLab;
  label: string;
}[] = [
  { nilai: 'radius-lab', label: LABEL_CAKUPAN_LOKASI['radius-lab'] },
  { nilai: 'tanpa-batas', label: LABEL_CAKUPAN_LOKASI['tanpa-batas'] },
];

export type Laboratorium = {
  id: string;
  code: string;
  name: string;
  building: string;
  floor: number | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  cakupanLokasi: CakupanLokasiLab;
  batasKeterlambatanMenit: number;
  jamMinimalBukaSesi: string;
  jamMaksimalBukaSesi: string;
  plusCode: string;
  pointType: string;
  roomCenterVerified: boolean;
  isActive: boolean;
};

export type InputLaboratorium = {
  code: string;
  name: string;
  building: string;
  floor: number | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  cakupanLokasi: CakupanLokasiLab;
  batasKeterlambatanMenit: number;
  jamMinimalBukaSesi?: string;
  jamMaksimalBukaSesi?: string;
  plusCode?: string;
  roomCenterVerified: boolean;
};

export type HasilAksiLab =
  | { ok: true; pesan: string; id?: string }
  | { ok: false; pesan: string };

const POLA_KODE_LAB = /^[A-Z0-9_]{2,20}$/;

function adalahCakupanLokasiValid(
  nilai: unknown,
): nilai is CakupanLokasiLab {
  return (
    nilai === 'radius-lab' ||
    nilai === 'area-gedung' ||
    nilai === 'tanpa-batas'
  );
}

function bacaKoordinat(
  lokasi: unknown,
): { latitude: number; longitude: number } | null {
  if (lokasi instanceof GeoPoint) {
    return {
      latitude: lokasi.latitude,
      longitude: lokasi.longitude,
    };
  }

  if (
    typeof lokasi === 'object' &&
    lokasi !== null &&
    'latitude' in lokasi &&
    'longitude' in lokasi &&
    typeof (lokasi as { latitude: unknown }).latitude === 'number' &&
    typeof (lokasi as { longitude: unknown }).longitude === 'number'
  ) {
    return {
      latitude: (lokasi as { latitude: number }).latitude,
      longitude: (lokasi as { longitude: number }).longitude,
    };
  }

  return null;
}

export function uraiDokumenLaboratorium(
  id: string,
  data: DocumentData,
): Laboratorium | null {
  const koordinat = bacaKoordinat(data.location);

  if (
    !koordinat ||
    typeof data.code !== 'string' ||
    typeof data.name !== 'string' ||
    typeof data.building !== 'string' ||
    typeof data.radiusMeters !== 'number' ||
    !Number.isFinite(data.radiusMeters) ||
    data.radiusMeters <= 0
  ) {
    return null;
  }

  const cekKoordinat = validasiKoordinat(
    koordinat.latitude,
    koordinat.longitude,
  );
  if (!cekKoordinat.ok) {
    return null;
  }

  const floor =
    typeof data.floor === 'number' && Number.isFinite(data.floor)
      ? data.floor
      : null;

  const cakupanLokasi = adalahCakupanLokasiValid(data.cakupanLokasi)
    ? data.cakupanLokasi
    : CAKUPAN_LOKASI_BAWAAN;

  const batasKeterlambatanMenit =
    typeof data.batasKeterlambatanMenit === 'number' &&
    Number.isInteger(data.batasKeterlambatanMenit) &&
    data.batasKeterlambatanMenit >= BATAS_TERLAMBAT_MIN
      ? data.batasKeterlambatanMenit
      : BATAS_KETERLAMBATAN_BAWAAN;

  const jamMinimalBukaSesi =
    typeof data.jamMinimalBukaSesi === 'string' &&
    data.jamMinimalBukaSesi.trim().length > 0
      ? data.jamMinimalBukaSesi.trim()
      : JAM_MINIMAL_BUKA_SESI_BAWAAN;

  const jamMaksimalBukaSesi =
    typeof data.jamMaksimalBukaSesi === 'string' &&
    data.jamMaksimalBukaSesi.trim().length > 0
      ? data.jamMaksimalBukaSesi.trim()
      : JAM_MAKSIMAL_BUKA_SESI_BAWAAN;

  return {
    id,
    code: data.code,
    name: data.name,
    building: data.building,
    floor,
    latitude: koordinat.latitude,
    longitude: koordinat.longitude,
    radiusMeters: data.radiusMeters,
    cakupanLokasi,
    batasKeterlambatanMenit,
    jamMinimalBukaSesi,
    jamMaksimalBukaSesi,
    plusCode: typeof data.plusCode === 'string' ? data.plusCode : '-',
    pointType: typeof data.pointType === 'string' ? data.pointType : 'lab',
    roomCenterVerified:
      typeof data.roomCenterVerified === 'boolean'
        ? data.roomCenterVerified
        : false,
    isActive: typeof data.isActive === 'boolean' ? data.isActive : true,
  };
}

/**
 * Menghasilkan konfigurasi lokasi presensi, grace period keterlambatan,
 * dan rentang jam buka sesi agar dapat dibaca konsisten oleh modul presensi, sesi, dan denda.
 */
export function konfigurasiPresensiDariLab(lab: Laboratorium) {
  return {
    labId: lab.id,
    labNama: lab.name,
    latitude: lab.latitude,
    longitude: lab.longitude,
    radiusMeters: lab.radiusMeters,
    cakupanLokasi: lab.cakupanLokasi,
    wajibValidasiRadius: lab.cakupanLokasi === 'radius-lab',
    gracePeriodMenit: lab.batasKeterlambatanMenit,
    jamMinimalBukaSesi: lab.jamMinimalBukaSesi,
    jamMaksimalBukaSesi: lab.jamMaksimalBukaSesi,
  };
}

export function validasiInputLaboratorium(
  input: InputLaboratorium,
): HasilValidasi {
  const kode = input.code.trim().toUpperCase();
  if (!POLA_KODE_LAB.test(kode)) {
    return {
      ok: false,
      pesan:
        'Kode laboratorium harus 2 sampai 20 karakter huruf kapital, angka, atau garis bawah (contoh: LAB_B).',
    };
  }

  if (!input.name.trim()) {
    return { ok: false, pesan: 'Nama laboratorium wajib diisi.' };
  }

  if (!input.building.trim()) {
    return { ok: false, pesan: 'Lokasi atau nama gedung wajib diisi.' };
  }

  if (
    input.floor !== null &&
    (!Number.isInteger(input.floor) || input.floor < -5 || input.floor > 100)
  ) {
    return {
      ok: false,
      pesan: 'Lantai harus berupa bilangan bulat yang valid atau dikosongkan.',
    };
  }

  const cekKoordinat = validasiKoordinat(input.latitude, input.longitude);
  if (!cekKoordinat.ok) {
    return cekKoordinat;
  }

  const cekRadius = validasiBilanganBulatRentang(
    input.radiusMeters,
    RADIUS_LAB_MIN,
    RADIUS_LAB_MAX,
    'Radius presensi',
  );
  if (!cekRadius.ok) {
    return cekRadius;
  }

  if (!adalahCakupanLokasiValid(input.cakupanLokasi)) {
    return { ok: false, pesan: 'Cakupan lokasi presensi tidak valid.' };
  }

  const cekBatasTerlambat = validasiBilanganBulatRentang(
    input.batasKeterlambatanMenit,
    BATAS_TERLAMBAT_MIN,
    BATAS_TERLAMBAT_MAX,
    'Batas keterlambatan',
  );
  if (!cekBatasTerlambat.ok) {
    return cekBatasTerlambat;
  }

  const jamMinimal =
    input.jamMinimalBukaSesi?.trim() || JAM_MINIMAL_BUKA_SESI_BAWAAN;
  const jamMaksimal =
    input.jamMaksimalBukaSesi?.trim() || JAM_MAKSIMAL_BUKA_SESI_BAWAAN;
  const cekJamSesi = validasiJamSesi(jamMinimal, jamMaksimal);
  if (!cekJamSesi.ok) {
    return cekJamSesi;
  }

  return { ok: true };
}

function pesanGalatLab(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const kode = (error as { code: unknown }).code;

    if (
      kode === 'permission-denied' ||
      kode === 'firestore/permission-denied'
    ) {
      return 'Akses perubahan data laboratorium ditolak oleh aturan keamanan Firestore.';
    }

    if (kode === 'unavailable' || kode === 'firestore/unavailable') {
      return 'Layanan Firestore sedang tidak terjangkau. Periksa koneksi internet Anda.';
    }

    if (kode === 'not-found' || kode === 'firestore/not-found') {
      return 'Dokumen laboratorium tidak ditemukan.';
    }
  }

  return 'Terjadi kesalahan saat memproses data laboratorium.';
}

export function dengarkanLaboratorium(
  db: Firestore,
  onData: (daftar: Laboratorium[]) => void,
  onError: (pesan: string) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, KOLEKSI_LABS),
    (snapshot) => {
      const daftar = snapshot.docs
        .map((dokumen) =>
          uraiDokumenLaboratorium(dokumen.id, dokumen.data()),
        )
        .filter((item): item is Laboratorium => item !== null);

      daftar.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      onData(daftar);
    },
    (error) => {
      onError(pesanGalatLab(error));
    },
  );
}

export function dengarkanLaboratoriumById(
  db: Firestore,
  labId: string,
  onData: (lab: Laboratorium | null) => void,
  onError: (pesan: string) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, KOLEKSI_LABS, labId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }

      onData(uraiDokumenLaboratorium(snapshot.id, snapshot.data()));
    },
    (error) => {
      onError(pesanGalatLab(error));
    },
  );
}

/**
 * Listener real-time konfigurasi lab per ID untuk modul operasional sesi/presensi (DHR-18, DHR-19).
 */
export function dengarkanKonfigurasiLabById(
  db: Firestore,
  labId: string,
  onData: (lab: Laboratorium | null) => void,
  onError: (pesan: string) => void,
): Unsubscribe {
  return dengarkanLaboratoriumById(db, labId, onData, onError);
}

/**
 * Mendengarkan daftar ruang lab fisik yang berelasi dengan mata kuliah milik Aslab.
 */
export function dengarkanRuangLabAslab(
  db: Firestore,
  mataKuliahId: string,
  onData: (daftar: Laboratorium[]) => void,
  onError: (pesan: string) => void,
): Unsubscribe {
  if (!mataKuliahId) {
    onData([]);
    return () => undefined;
  }

  const relasiRef = collection(
    db,
    'mataKuliah',
    mataKuliahId,
    KOLEKSI_LABS,
  ).withConverter(mataKuliahLabConverter);

  let listenerLab: Unsubscribe[] = [];

  function bersihkanListenerLab() {
    for (const berhenti of listenerLab) {
      berhenti();
    }
    listenerLab = [];
  }

  const berhentiRelasi = onSnapshot(
    relasiRef,
    (snapshot) => {
      bersihkanListenerLab();

      const labIds = snapshot.docs
        .map((dokumen) => dokumen.data().labId || dokumen.id)
        .filter((id) => Boolean(id));

      if (labIds.length === 0) {
        onData([]);
        return;
      }

      const petaLab = new Map<string, Laboratorium>();

      function kirimDaftar() {
        const daftar = Array.from(petaLab.values()).sort((a, b) =>
          a.name.localeCompare(b.name, 'id'),
        );
        onData(daftar);
      }

      listenerLab = labIds.map((labId) =>
        onSnapshot(
          doc(db, KOLEKSI_LABS, labId),
          (labSnap) => {
            if (!labSnap.exists()) {
              petaLab.delete(labId);
            } else {
              const terurai = uraiDokumenLaboratorium(
                labSnap.id,
                labSnap.data(),
              );
              if (terurai) {
                petaLab.set(labId, terurai);
              } else {
                petaLab.delete(labId);
              }
            }
            kirimDaftar();
          },
          (error) => {
            onError(pesanGalatLab(error));
          },
        ),
      );
    },
    (error) => {
      onError(pesanGalatLab(error));
    },
  );

  return () => {
    bersihkanListenerLab();
    berhentiRelasi();
  };
}

export async function buatLaboratorium(
  db: Firestore,
  input: InputLaboratorium,
  konteks?: { aslabId: string; mataKuliahId?: string },
): Promise<HasilAksiLab> {
  const hasilValidasi = validasiInputLaboratorium(input);
  if (!hasilValidasi.ok) {
    return hasilValidasi;
  }

  const kode = input.code.trim().toUpperCase();
  const labId = kode.toLowerCase();
  const referensi = doc(db, KOLEKSI_LABS, labId);

  try {
    const eksisting = await getDoc(referensi);
    if (eksisting.exists()) {
      return {
        ok: false,
        pesan: `Laboratorium dengan kode ${kode} sudah terdaftar.`,
      };
    }

    const plusCode = input.plusCode?.trim() || '-';
    const namaLab = input.name.trim();
    const jamMinimalBukaSesi =
      input.jamMinimalBukaSesi?.trim() || JAM_MINIMAL_BUKA_SESI_BAWAAN;
    const jamMaksimalBukaSesi =
      input.jamMaksimalBukaSesi?.trim() || JAM_MAKSIMAL_BUKA_SESI_BAWAAN;

    const batch = writeBatch(db);
    batch.set(referensi, {
      code: kode,
      name: namaLab,
      building: input.building.trim(),
      floor: input.floor,
      location: new GeoPoint(input.latitude, input.longitude),
      radiusMeters: input.radiusMeters,
      cakupanLokasi: input.cakupanLokasi,
      batasKeterlambatanMenit: input.batasKeterlambatanMenit,
      jamMinimalBukaSesi,
      jamMaksimalBukaSesi,
      plusCode,
      pointType: 'lab',
      roomCenterVerified: input.roomCenterVerified,
      isActive: true,
      dibuatPada: serverTimestamp(),
      diperbaruiPada: serverTimestamp(),
    });

    if (konteks?.aslabId && konteks.mataKuliahId) {
      batch.set(
        doc(db, KOLEKSI_LABS, labId, 'penugasanAslab', konteks.aslabId),
        {
          uid: konteks.aslabId,
          aslabId: konteks.aslabId,
          mataKuliahId: konteks.mataKuliahId,
          labId,
          status: 'aktif',
          dibuatPada: serverTimestamp(),
        },
      );
      batch.set(
        doc(db, 'mataKuliah', konteks.mataKuliahId, KOLEKSI_LABS, labId),
        {
          labId,
          namaLab,
          mataKuliahId: konteks.mataKuliahId,
        },
      );
    }

    await batch.commit();

    return {
      ok: true,
      id: labId,
      pesan: 'Laboratorium berhasil ditambahkan.',
    };
  } catch (error) {
    return {
      ok: false,
      pesan: pesanGalatLab(error),
    };
  }
}

export async function perbaruiLaboratorium(
  db: Firestore,
  labId: string,
  input: InputLaboratorium,
): Promise<HasilAksiLab> {
  const hasilValidasi = validasiInputLaboratorium(input);
  if (!hasilValidasi.ok) {
    return hasilValidasi;
  }

  const referensi = doc(db, KOLEKSI_LABS, labId);
  const plusCode = input.plusCode?.trim() || '-';
  const jamMinimalBukaSesi =
    input.jamMinimalBukaSesi?.trim() || JAM_MINIMAL_BUKA_SESI_BAWAAN;
  const jamMaksimalBukaSesi =
    input.jamMaksimalBukaSesi?.trim() || JAM_MAKSIMAL_BUKA_SESI_BAWAAN;

  try {
    await updateDoc(referensi, {
      name: input.name.trim(),
      building: input.building.trim(),
      floor: input.floor,
      location: new GeoPoint(input.latitude, input.longitude),
      radiusMeters: input.radiusMeters,
      cakupanLokasi: input.cakupanLokasi,
      batasKeterlambatanMenit: input.batasKeterlambatanMenit,
      jamMinimalBukaSesi,
      jamMaksimalBukaSesi,
      plusCode,
      roomCenterVerified: input.roomCenterVerified,
      diperbaruiPada: serverTimestamp(),
    });

    return {
      ok: true,
      id: labId,
      pesan: 'Informasi dan konfigurasi laboratorium berhasil disimpan.',
    };
  } catch (error) {
    return {
      ok: false,
      pesan: pesanGalatLab(error),
    };
  }
}

export async function ubahStatusLaboratorium(
  db: Firestore,
  labId: string,
  isActive: boolean,
): Promise<HasilAksiLab> {
  const referensi = doc(db, KOLEKSI_LABS, labId);

  try {
    await updateDoc(referensi, {
      isActive,
      diperbaruiPada: serverTimestamp(),
    });

    return {
      ok: true,
      id: labId,
      pesan: isActive
        ? 'Laboratorium berhasil diaktifkan kembali.'
        : 'Laboratorium berhasil dinonaktifkan.',
    };
  } catch (error) {
    return {
      ok: false,
      pesan: pesanGalatLab(error),
    };
  }
}

export async function hapusLaboratoriumJikaBelumDipakai(
  db: Firestore,
  labId: string,
  konteks?: { aslabId?: string; mataKuliahId?: string },
): Promise<HasilAksiLab> {
  if (!konteks?.aslabId || !konteks.mataKuliahId) {
    return {
      ok: false,
      pesan: 'Profil aslab tidak lengkap untuk memeriksa riwayat laboratorium.',
    };
  }

  try {
    const [snapKelasLab, snapTagihanLab, snapKelasAslab] = await Promise.all([
      getDocs(
        query(
          collection(db, 'kelas'),
          where('aslabId', '==', konteks.aslabId),
          where('mataKuliahId', '==', konteks.mataKuliahId),
          where('labId', '==', labId),
          limit(1),
        ),
      ),
      getDocs(
        query(
          collection(db, 'tagihan'),
          where('mataKuliahId', '==', konteks.mataKuliahId),
          where('laboratoriumId', '==', labId),
          limit(1),
        ),
      ),
      getDocs(
        query(
          collection(db, 'kelas'),
          where('aslabId', '==', konteks.aslabId),
          where('mataKuliahId', '==', konteks.mataKuliahId),
        ),
      ),
    ]);

    if (!snapKelasLab.empty) {
      return {
        ok: false,
        pesan:
          'Laboratorium sudah dipakai oleh kelas. Gunakan Nonaktifkan agar riwayat tetap aman.',
      };
    }

    if (!snapTagihanLab.empty) {
      return {
        ok: false,
        pesan:
          'Laboratorium sudah memiliki riwayat tagihan. Gunakan Nonaktifkan agar riwayat tetap aman.',
      };
    }

    const hasilSesiPerKelas = await Promise.all(
      snapKelasAslab.docs.map((dokKelas) =>
        getDocs(
          query(
            collection(db, 'sesi'),
            where('kelasId', '==', dokKelas.id),
            where('labId', '==', labId),
            limit(1),
          ),
        ),
      ),
    );

    if (hasilSesiPerKelas.some((snap) => !snap.empty)) {
      return {
        ok: false,
        pesan:
          'Laboratorium sudah memiliki riwayat sesi praktikum. Gunakan Nonaktifkan agar riwayat tetap aman.',
      };
    }

    const batch = writeBatch(db);
    batch.delete(doc(db, KOLEKSI_LABS, labId));
    batch.delete(
      doc(db, KOLEKSI_LABS, labId, 'penugasanAslab', konteks.aslabId),
    );
    batch.delete(
      doc(db, 'mataKuliah', konteks.mataKuliahId, KOLEKSI_LABS, labId),
    );
    await batch.commit();

    return {
      ok: true,
      id: labId,
      pesan: 'Laboratorium berhasil dihapus.',
    };
  } catch (error) {
    return {
      ok: false,
      pesan: pesanGalatLab(error),
    };
  }
}

export type SesiMonitoringAslab = {
  id: string;
  kelasId: string;
  kelasNama: string;
  labId: string;
  labNama: string;
  asistenId: string;
  asprakNama: string;
  hari: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
  status: StatusSesi;
  jumlahPeserta: number;
  jumlahHadir: number;
};

export type HasilMuatMonitoring<T> =
  | { ok: true; data: T }
  | { ok: false; pesan: string };

/**
 * Mendengarkan seluruh sesi dari daftar kelas milik Aslab secara real-time,
 * termasuk nama Asprak dan jumlah presensi hadir (tidak termasuk excused-absence).
 */
export function dengarkanSesiKelasAslab(
  db: Firestore,
  daftarKelas: {
    id: string;
    nama: string;
    lab: string;
    labId: string;
    pesertaIds: string[];
  }[],
  onData: (hasil: HasilMuatMonitoring<SesiMonitoringAslab[]>) => void,
): Unsubscribe {
  if (daftarKelas.length === 0) {
    onData({ ok: true, data: [] });
    return () => {};
  }

  let aktif = true;
  const asprakNamaCache = new Map<string, string>();
  const sesiByKelas = new Map<string, SesiMonitoringAslab[]>();

  async function ambilNamaAsprak(uid: string): Promise<string> {
    const bersih = uid.trim();
    if (!bersih) return 'Belum ditugaskan';
    const tersimpan = asprakNamaCache.get(bersih);
    if (tersimpan) return tersimpan;

    try {
      const snap = await getDoc(
        doc(db, 'users', bersih).withConverter(userConverter),
      );
      const nama = snap.exists()
        ? snap.data().nama
        : `Asprak (${bersih.slice(0, 6)})`;
      asprakNamaCache.set(bersih, nama);
      return nama;
    } catch {
      return `Asprak (${bersih.slice(0, 6)})`;
    }
  }

  async function hitungHadirSesi(sesiId: string): Promise<number> {
    try {
      const snap = await getDocs(collection(db, 'sesi', sesiId, 'presensi'));
      let hadir = 0;
      for (const dok of snap.docs) {
        if (dok.data().statusKehadiran !== 'excused-absence') {
          hadir += 1;
        }
      }
      return hadir;
    } catch {
      return 0;
    }
  }

  function kirimGabungan() {
    if (!aktif) return;
    const gabungan = Array.from(sesiByKelas.values())
      .flat()
      .sort((a, b) => {
        const cmpTanggal = a.tanggal.localeCompare(b.tanggal);
        if (cmpTanggal !== 0) return cmpTanggal;
        return a.jamMulai.localeCompare(b.jamMulai);
      });
    onData({ ok: true, data: gabungan });
  }

  const daftarBerhenti = daftarKelas.map((kelas) => {
    const rujukan = query(
      collection(db, 'sesi').withConverter(sesiConverter),
      where('kelasId', '==', kelas.id),
    );

    return onSnapshot(
      rujukan,
      (snapshot) => {
        void (async () => {
          try {
            const baris = await Promise.all(
              snapshot.docs.map(async (dok) => {
                const data = dok.data();
                const [asprakNama, jumlahHadir] = await Promise.all([
                  ambilNamaAsprak(data.asistenId),
                  hitungHadirSesi(dok.id),
                ]);

                return {
                  id: dok.id,
                  kelasId: data.kelasId,
                  kelasNama: kelas.nama,
                  labId: data.labId || kelas.labId,
                  labNama: data.labNama || kelas.lab,
                  asistenId: data.asistenId,
                  asprakNama,
                  hari: data.hari,
                  tanggal: data.tanggal,
                  jamMulai: data.jamMulai,
                  jamSelesai: data.jamSelesai,
                  status: data.status,
                  jumlahPeserta: kelas.pesertaIds.length,
                  jumlahHadir,
                } satisfies SesiMonitoringAslab;
              }),
            );

            sesiByKelas.set(kelas.id, baris);
            kirimGabungan();
          } catch (error) {
            if (aktif) {
              onData({ ok: false, pesan: pesanGalatLab(error) });
            }
          }
        })();
      },
      (error) => {
        if (aktif) {
          onData({ ok: false, pesan: pesanGalatLab(error) });
        }
      },
    );
  });

  return () => {
    aktif = false;
    for (const berhenti of daftarBerhenti) {
      berhenti();
    }
  };
}

export type ItemKeuanganAslab = {
  id: string;
  praktikanId: string;
  praktikanNama: string;
  praktikanNim: string;
  kelasId: string;
  kelasNama: string;
  laboratoriumId: string;
  labNama: string;
  nominal: number;
  alasan: string;
  status: StatusTagihanFirestore;
  tanggal: string;
  tanggalLabel: string;
  dibuatPadaMs: number;
};

function formatTanggalIsoLokal(tanggal: Date): string {
  if (Number.isNaN(tanggal.getTime()) || tanggal.getTime() === 0) {
    return '';
  }
  const tahun = tanggal.getFullYear();
  const bulan = String(tanggal.getMonth() + 1).padStart(2, '0');
  const hari = String(tanggal.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
}

function bacaTimestampTagihan(nilai: unknown): Date {
  if (
    nilai &&
    typeof (nilai as { toDate?: () => Date }).toDate === 'function'
  ) {
    return (nilai as { toDate: () => Date }).toDate();
  }
  return new Date(0);
}

function formatTanggalSingkat(tanggal: Date): string {
  if (Number.isNaN(tanggal.getTime()) || tanggal.getTime() === 0) {
    return '—';
  }
  const jam = String(tanggal.getHours()).padStart(2, '0');
  const menit = String(tanggal.getMinutes()).padStart(2, '0');
  return `${tanggal.getDate()}/${tanggal.getMonth() + 1}/${tanggal.getFullYear()} · ${jam}:${menit}`;
}

/**
 * Mendengarkan daftar tagihan denda pada mata kuliah yang dikelola Aslab
 * secara real-time, lalu memperkaya nama praktikan, kelas, dan ruang lab.
 */
export function dengarkanKeuanganAslab(
  db: Firestore,
  {
    mataKuliahId,
    daftarLab,
    daftarKelas,
  }: {
    mataKuliahId?: string;
    daftarLab: { id: string; name: string }[];
    daftarKelas: { id: string; nama: string; lab: string; labId: string }[];
  },
  onData: (hasil: HasilMuatMonitoring<ItemKeuanganAslab[]>) => void,
): Unsubscribe {
  const mkId = mataKuliahId?.trim();
  if (!mkId) {
    onData({ ok: true, data: [] });
    return () => {};
  }

  let aktif = true;
  const praktikanCache = new Map<
    string,
    { nama: string; nomorInduk: string }
  >();
  const labNamaById = new Map(daftarLab.map((item) => [item.id, item.name]));
  const kelasById = new Map(daftarKelas.map((item) => [item.id, item]));

  async function ambilProfilPraktikan(
    uid: string,
  ): Promise<{ nama: string; nomorInduk: string }> {
    const bersih = uid.trim();
    if (!bersih) {
      return { nama: 'Praktikan', nomorInduk: '-' };
    }
    const tersimpan = praktikanCache.get(bersih);
    if (tersimpan) return tersimpan;

    try {
      const snap = await getDoc(
        doc(db, 'users', bersih).withConverter(userConverter),
      );
      const profil = snap.exists()
        ? {
            nama: snap.data().nama,
            nomorInduk: snap.data().nomorInduk || '-',
          }
        : {
            nama: `Praktikan (${bersih.slice(0, 6)})`,
            nomorInduk: '-',
          };
      praktikanCache.set(bersih, profil);
      return profil;
    } catch {
      return {
        nama: `Praktikan (${bersih.slice(0, 6)})`,
        nomorInduk: '-',
      };
    }
  }

  const rujukan = query(
    collection(db, 'tagihan').withConverter(tagihanConverter),
    where('mataKuliahId', '==', mkId),
  );

  const berhenti = onSnapshot(
    rujukan,
    (snapshot) => {
      void (async () => {
        try {
          const baris = await Promise.all(
            snapshot.docs.map(async (dok) => {
              const data = dok.data();
              const profil = await ambilProfilPraktikan(data.praktikanId);
              const kelas = kelasById.get(data.kelasId);
              const labNama =
                labNamaById.get(data.laboratoriumId) ??
                kelas?.lab ??
                data.laboratoriumId;
              const dibuatObj = tanggalTagihan(data);
              const pelunasanObj =
                data.status === 'dibayar'
                  ? bacaTimestampTagihan(data.diperbaruiPada)
                  : new Date(0);
              const tanggalObj =
                data.status === 'dibayar' && pelunasanObj.getTime() > 0
                  ? pelunasanObj
                  : dibuatObj;

              return {
                id: dok.id,
                praktikanId: data.praktikanId,
                praktikanNama: profil.nama,
                praktikanNim: profil.nomorInduk,
                kelasId: data.kelasId,
                kelasNama: kelas?.nama ?? 'Kelas Praktikum',
                laboratoriumId: data.laboratoriumId,
                labNama,
                nominal: Number.isFinite(data.nominal) ? data.nominal : 0,
                alasan: alasanTagihan(data),
                status: data.status,
                tanggal: formatTanggalIsoLokal(tanggalObj),
                tanggalLabel: formatTanggalSingkat(tanggalObj),
                dibuatPadaMs: tanggalObj.getTime(),
              } satisfies ItemKeuanganAslab;
            }),
          );

          baris.sort((a, b) => b.dibuatPadaMs - a.dibuatPadaMs);
          if (aktif) {
            onData({ ok: true, data: baris });
          }
        } catch (error) {
          if (aktif) {
            onData({ ok: false, pesan: pesanGalatLab(error) });
          }
        }
      })();
    },
    (error) => {
      if (aktif) {
        onData({ ok: false, pesan: pesanGalatLab(error) });
      }
    },
  );

  return () => {
    aktif = false;
    berhenti();
  };
}
