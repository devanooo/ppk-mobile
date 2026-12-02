import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';

import {
  kelasConverter,
  mataKuliahConverter,
  userConverter,
} from '@/lib/konversi';
import type { Laboratorium } from '@/lib/laboratorium';
import {
  validasiWaktuSesi,
  type DataLabSesi,
  type SesiFirestore,
} from '@/lib/sesi';
import {
  buatNamaKelasMatkul,
  validasiNim,
  type BarisReviewBulk,
  type PayloadBulkAsprak,
  type PayloadBulkKelas,
  type PayloadBulkPraktikan,
} from '@/lib/validasi';
import type { KelasFirestore } from '@/types/firestore';
import { pesanDariGalat } from './izin-aturan';

export type Kelas = {
  id: string;
  nama: string;
  lab: string;
  asistenId: string;
  pesertaIds: string[];
  dibuatPada: Date;
};

export type HasilMuat<T> =
  | { ok: true; data: T }
  | { ok: false; pesan: string };

export type HasilAksi = {
  ok: boolean;
  pesan: string;
};

function keKelas(id: string, data: KelasFirestore): Kelas {
  return {
    id,
    nama: data.nama,
    lab: data.lab,
    asistenId: data.asistenId,
    pesertaIds: data.pesertaIds,
    dibuatPada: data.dibuatPada?.toDate() ?? new Date(0),
  };
}

function validasiKelas(nama: string, lab: string): HasilAksi {
  if (!nama.trim()) {
    return { ok: false, pesan: 'Nama kelas belum diisi' };
  }

  if (!lab.trim()) {
    return { ok: false, pesan: 'Lab belum dipilih' };
  }

  return { ok: true, pesan: 'Data kelas valid' };
}

function pesanGalatKelas(galat: unknown): string {
  return pesanDariGalat(galat, 'Operasi kelas gagal dilakukan');
}

/** Mendengarkan kelas yang dimiliki satu asisten. */
export function dengarkanKelasAsisten(
  db: Firestore,
  asistenId: string,
  onData: (hasil: HasilMuat<Kelas[]>) => void,
): () => void {
  const koleksi = collection(db, 'kelas').withConverter(kelasConverter);

  const rujukan = query(
    koleksi,
    where('asistenId', '==', asistenId),
  );

  return onSnapshot(
    rujukan,
    (snapshot) => {
      const data = snapshot.docs.map((dokumen) =>
        keKelas(dokumen.id, dokumen.data()),
      );

      onData({ ok: true, data });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanGalatKelas(galat) });
    },
  );
}

/** Membuat kelas baru. */
export async function buatKelas({
  db,
  nama,
  lab,
  asistenId,
}: {
  db: Firestore;
  nama: string;
  lab: string;
  asistenId: string;
}): Promise<HasilAksi> {
  const validasi = validasiKelas(nama, lab);

  if (!validasi.ok) return validasi;

  try {
    const koleksi = collection(db, 'kelas').withConverter(kelasConverter);

    await addDoc(koleksi, {
      nama: nama.trim(),
      lab: lab.trim(),
      asistenId,
      pesertaIds: [],
      dibuatPada: serverTimestamp(),
    });

    return { ok: true, pesan: 'Kelas berhasil dibuat' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mengubah nama dan lab kelas milik asisten. */
export async function ubahKelas({
  db,
  kelasId,
  asistenId,
  nama,
  lab,
}: {
  db: Firestore;
  kelasId: string;
  asistenId: string;
  nama: string;
  lab: string;
}): Promise<HasilAksi> {
  const validasi = validasiKelas(nama, lab);

  if (!validasi.ok) return validasi;

  try {
    const rujukan = doc(db, 'kelas', kelasId).withConverter(kelasConverter);
    const hasilKelas = await getDoc(rujukan);

    if (
      !hasilKelas.exists() ||
      hasilKelas.data().asistenId !== asistenId
    ) {
      return {
        ok: false,
        pesan: 'Kamu tidak memiliki akses ke kelas ini',
      };
    }

    await updateDoc(rujukan, {
      nama: nama.trim(),
      lab: lab.trim(),
    });

    return { ok: true, pesan: 'Kelas berhasil diperbarui' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menambahkan praktikan ke kelas. */
export async function tambahPeserta({
  db,
  kelasId,
  praktikanId,
}: {
  db: Firestore;
  kelasId: string;
  praktikanId: string;
}): Promise<HasilAksi> {
  try {
    await updateDoc(doc(db, 'kelas', kelasId), {
      pesertaIds: arrayUnion(praktikanId),
    });

    return { ok: true, pesan: 'Peserta berhasil ditambahkan' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menghapus praktikan dari kelas. */
export async function hapusPeserta({
  db,
  kelasId,
  praktikanId,
}: {
  db: Firestore;
  kelasId: string;
  praktikanId: string;
}): Promise<HasilAksi> {
  try {
    await updateDoc(doc(db, 'kelas', kelasId), {
      pesertaIds: arrayRemove(praktikanId),
    });

    return { ok: true, pesan: 'Peserta berhasil dihapus' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menghapus kelas hanya jika belum memiliki sesi. */
export async function hapusKelas({
  db,
  kelasId,
  asistenId,
}: {
  db: Firestore;
  kelasId: string;
  asistenId: string;
}): Promise<HasilAksi> {
  try {
    const rujukanKelas = doc(db, 'kelas', kelasId).withConverter(kelasConverter);
    const hasilKelas = await getDoc(rujukanKelas);

    if (
      !hasilKelas.exists() ||
      hasilKelas.data().asistenId !== asistenId
    ) {
      return {
        ok: false,
        pesan: 'Kamu tidak memiliki akses ke kelas ini',
      };
    }

    const rujukanSesi = query(
      collection(db, 'sesi'),
      where('kelasId', '==', kelasId),
      where('asistenId', '==', asistenId),
      limit(1),
    );

    const hasilSesi = await getDocs(rujukanSesi);

    if (!hasilSesi.empty) {
      return {
        ok: false,
        pesan: 'Kelas tidak dapat dihapus karena sudah memiliki sesi',
      };
    }

    await deleteDoc(rujukanKelas);

    return { ok: true, pesan: 'Kelas berhasil dihapus' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

// =========================================================
// LAYANAN KELOLA KELAS ASLAB (SPRINT 4)
// =========================================================

export type MataKuliahInfo = {
  id: string;
  kode: string | null;
  nama: string;
};

export type KelasAslab = {
  id: string;
  nama: string;
  lab: string;
  labId: string;
  mataKuliahId: string;
  aslabId: string;
  asistenId: string;
  pesertaIds: string[];
  dibuatPada: Date;
};

function keKelasAslab(id: string, data: KelasFirestore): KelasAslab {
  return {
    id,
    nama: data.nama,
    lab: data.lab,
    labId: data.labId ?? '',
    mataKuliahId: data.mataKuliahId ?? '',
    aslabId: data.aslabId ?? '',
    asistenId: data.asistenId,
    pesertaIds: data.pesertaIds ?? [],
    dibuatPada: data.dibuatPada?.toDate() ?? new Date(0),
  };
}

/** Mendengarkan profil mata kuliah yang dikelola Aslab. */
export function dengarkanMataKuliahById(
  db: Firestore,
  mataKuliahId: string,
  onData: (hasil: HasilMuat<MataKuliahInfo | null>) => void,
): () => void {
  if (!mataKuliahId.trim()) {
    onData({ ok: true, data: null });
    return () => {};
  }

  const rujukan = doc(db, 'mataKuliah', mataKuliahId).withConverter(
    mataKuliahConverter,
  );

  return onSnapshot(
    rujukan,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData({ ok: true, data: null });
        return;
      }

      const data = snapshot.data();
      onData({
        ok: true,
        data: {
          id: snapshot.id,
          kode: data.kode ?? null,
          nama: data.nama,
        },
      });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanGalatKelas(galat) });
    },
  );
}

/** Mendengarkan daftar kelas milik Aslab pada mata kuliah tanggung jawabnya. */
export function dengarkanKelasAslab(
  db: Firestore,
  aslabId: string,
  mataKuliahId: string,
  onData: (hasil: HasilMuat<KelasAslab[]>) => void,
): () => void {
  if (!aslabId.trim() || !mataKuliahId.trim()) {
    onData({ ok: true, data: [] });
    return () => {};
  }

  const koleksi = collection(db, 'kelas').withConverter(kelasConverter);
  const rujukan = query(
    koleksi,
    where('aslabId', '==', aslabId),
    where('mataKuliahId', '==', mataKuliahId),
  );

  return onSnapshot(
    rujukan,
    (snapshot) => {
      const data = snapshot.docs
        .map((dokumen) => keKelasAslab(dokumen.id, dokumen.data()))
        .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

      onData({ ok: true, data });
    },
    (galat) => {
      onData({ ok: false, pesan: pesanGalatKelas(galat) });
    },
  );
}

async function cekDuplikasiNamaKelasAslab({
  db,
  aslabId,
  mataKuliahId,
  namaLengkap,
  kecualiKelasId,
}: {
  db: Firestore;
  aslabId: string;
  mataKuliahId: string;
  namaLengkap: string;
  kecualiKelasId?: string;
}): Promise<boolean> {
  const koleksi = collection(db, 'kelas').withConverter(kelasConverter);
  const rujukan = query(
    koleksi,
    where('aslabId', '==', aslabId),
    where('mataKuliahId', '==', mataKuliahId),
  );

  const hasil = await getDocs(rujukan);
  const target = namaLengkap.trim().toLowerCase();

  return hasil.docs.some(
    (dokumen) =>
      dokumen.id !== kecualiKelasId &&
      dokumen.data().nama.trim().toLowerCase() === target,
  );
}

/** Membuat satu kelas praktikum baru oleh Aslab ({Matkul} - Kelas {Kode}). */
export async function buatKelasAslab({
  db,
  aslabId,
  mataKuliahId,
  namaMataKuliah,
  namaKelas,
  labId,
  labNama,
}: {
  db: Firestore;
  aslabId: string;
  mataKuliahId: string;
  namaMataKuliah: string;
  namaKelas: string;
  labId: string;
  labNama: string;
}): Promise<HasilAksi> {
  if (!aslabId.trim() || !mataKuliahId.trim() || !namaMataKuliah.trim()) {
    return { ok: false, pesan: 'Profil mata kuliah Aslab belum lengkap' };
  }

  if (!namaKelas.trim()) {
    return { ok: false, pesan: 'Nama/kode kelas belum diisi' };
  }

  if (!labId.trim() || !labNama.trim()) {
    return { ok: false, pesan: 'Lab fisik utama belum dipilih' };
  }

  const namaGabungan = buatNamaKelasMatkul(namaMataKuliah, namaKelas);

  try {
    const sudahAda = await cekDuplikasiNamaKelasAslab({
      db,
      aslabId,
      mataKuliahId,
      namaLengkap: namaGabungan,
    });

    if (sudahAda) {
      return {
        ok: false,
        pesan: `Kelas "${namaGabungan}" sudah terdaftar`,
      };
    }

    const koleksi = collection(db, 'kelas').withConverter(kelasConverter);
    await addDoc(koleksi, {
      nama: namaGabungan,
      lab: labNama.trim(),
      labId: labId.trim(),
      mataKuliahId,
      aslabId,
      asistenId: '',
      pesertaIds: [],
      dibuatPada: serverTimestamp(),
    });

    return { ok: true, pesan: `Kelas "${namaGabungan}" berhasil dibuat` };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mengubah nama kelas dan lab fisik utama oleh Aslab pengelola. */
export async function ubahKelasAslab({
  db,
  aslabId,
  mataKuliahId,
  kelasId,
  namaMataKuliah,
  namaKelas,
  labId,
  labNama,
}: {
  db: Firestore;
  aslabId: string;
  mataKuliahId: string;
  kelasId: string;
  namaMataKuliah: string;
  namaKelas: string;
  labId: string;
  labNama: string;
}): Promise<HasilAksi> {
  if (!aslabId.trim() || !mataKuliahId.trim() || !namaMataKuliah.trim()) {
    return { ok: false, pesan: 'Profil mata kuliah Aslab belum lengkap' };
  }

  if (!namaKelas.trim()) {
    return { ok: false, pesan: 'Nama/kode kelas belum diisi' };
  }

  if (!labId.trim() || !labNama.trim()) {
    return { ok: false, pesan: 'Lab fisik utama belum dipilih' };
  }

  const namaGabungan = buatNamaKelasMatkul(namaMataKuliah, namaKelas);

  try {
    const sudahAda = await cekDuplikasiNamaKelasAslab({
      db,
      aslabId,
      mataKuliahId,
      namaLengkap: namaGabungan,
      kecualiKelasId: kelasId,
    });

    if (sudahAda) {
      return {
        ok: false,
        pesan: `Kelas "${namaGabungan}" sudah digunakan kelas lain`,
      };
    }

    await updateDoc(doc(db, 'kelas', kelasId), {
      nama: namaGabungan,
      lab: labNama.trim(),
      labId: labId.trim(),
    });

    return { ok: true, pesan: `Kelas "${namaGabungan}" berhasil diperbarui` };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menghapus kelas milik Aslab hanya jika belum memiliki sesi. */
export async function hapusKelasAslab({
  db,
  kelasId,
}: {
  db: Firestore;
  kelasId: string;
}): Promise<HasilAksi> {
  try {
    const hasilSesi = await getDocs(
      query(
        collection(db, 'sesi'),
        where('kelasId', '==', kelasId),
        limit(1),
      ),
    );

    if (!hasilSesi.empty) {
      return {
        ok: false,
        pesan: 'Kelas tidak dapat dihapus karena sudah memiliki sesi',
      };
    }

    await deleteDoc(doc(db, 'kelas', kelasId));

    return { ok: true, pesan: 'Kelas berhasil dihapus' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menyimpan banyak kelas sekaligus dari hasil review CSV menggunakan writeBatch. */
export async function buatKelasMassalAslab({
  db,
  aslabId,
  mataKuliahId,
  namaMataKuliah,
  barisDiterima,
  daftarLab,
}: {
  db: Firestore;
  aslabId: string;
  mataKuliahId: string;
  namaMataKuliah: string;
  barisDiterima: BarisReviewBulk<PayloadBulkKelas>[];
  daftarLab: Laboratorium[];
}): Promise<HasilAksi> {
  if (!aslabId.trim() || !mataKuliahId.trim() || !namaMataKuliah.trim()) {
    return { ok: false, pesan: 'Profil mata kuliah Aslab belum lengkap' };
  }

  const kandidat = barisDiterima.filter((item) => item.status === 'diterima');
  if (kandidat.length === 0) {
    return {
      ok: false,
      pesan: 'Tidak ada baris berstatus diterima untuk disimpan',
    };
  }

  try {
    const hasilAda = await getDocs(
      query(
        collection(db, 'kelas').withConverter(kelasConverter),
        where('aslabId', '==', aslabId),
        where('mataKuliahId', '==', mataKuliahId),
      ),
    );

    const namaTerpakai = new Set(
      hasilAda.docs.map((dok) => dok.data().nama.trim().toLowerCase()),
    );

    const daftarSiap: {
      nama: string;
      labId: string;
      lab: string;
    }[] = [];

    for (const baris of kandidat) {
      const namaGabungan = buatNamaKelasMatkul(
        namaMataKuliah,
        baris.data.namaKelas,
      );

      if (!namaGabungan) {
        return {
          ok: false,
          pesan: `Baris #${baris.nomorBaris}: nama kelas tidak valid`,
        };
      }

      const kunciNama = namaGabungan.toLowerCase();
      if (namaTerpakai.has(kunciNama)) {
        return {
          ok: false,
          pesan: `Baris #${baris.nomorBaris}: kelas "${namaGabungan}" duplikat atau sudah terdaftar`,
        };
      }

      const targetLab = baris.data.kodeLab.trim().toLowerCase();
      const labCocok = daftarLab.find(
        (lab) =>
          lab.code.trim().toLowerCase() === targetLab ||
          lab.id.trim().toLowerCase() === targetLab,
      );

      if (!labCocok) {
        return {
          ok: false,
          pesan: `Baris #${baris.nomorBaris}: kode lab "${baris.data.kodeLab}" tidak ditemukan`,
        };
      }

      namaTerpakai.add(kunciNama);
      daftarSiap.push({
        nama: namaGabungan,
        labId: labCocok.id,
        lab: labCocok.name,
      });
    }

    const UKURAN_BATCH = 400;
    const koleksi = collection(db, 'kelas').withConverter(kelasConverter);

    for (let i = 0; i < daftarSiap.length; i += UKURAN_BATCH) {
      const batch = writeBatch(db);
      const potongan = daftarSiap.slice(i, i + UKURAN_BATCH);

      for (const item of potongan) {
        const ref = doc(koleksi);
        batch.set(ref, {
          nama: item.nama,
          lab: item.lab,
          labId: item.labId,
          mataKuliahId,
          aslabId,
          asistenId: '',
          pesertaIds: [],
          dibuatPada: serverTimestamp(),
        });
      }

      await batch.commit();
    }

    return {
      ok: true,
      pesan: `${daftarSiap.length} kelas berhasil disimpan ke database`,
    };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

// =========================================================
// CRUD SESI OLEH ASLAB (SPRINT 4)
// =========================================================

function ubahTimestampKeDate(waktu: unknown): Date | undefined {
  if (waktu && typeof (waktu as Timestamp).toDate === 'function') {
    return (waktu as Timestamp).toDate();
  }
  return undefined;
}

function keSesiAslab(
  id: string,
  data: Record<string, unknown>,
): SesiFirestore {
  return {
    id,
    kelasId: String(data.kelasId ?? ''),
    asistenId: String(data.asistenId ?? ''),
    hari: String(data.hari ?? ''),
    tanggal: String(data.tanggal ?? ''),
    jamMulai: String(data.jamMulai ?? ''),
    jamSelesai: String(data.jamSelesai ?? ''),
    status: (data.status as SesiFirestore['status']) ?? 'belum-dibuka',
    dibuatPada: ubahTimestampKeDate(data.dibuatPada) ?? new Date(0),
    dibukaPada: ubahTimestampKeDate(data.dibukaPada),
    ditutupPada: ubahTimestampKeDate(data.ditutupPada),
    labId: typeof data.labId === 'string' ? data.labId : undefined,
    labNama: typeof data.labNama === 'string' ? data.labNama : undefined,
    labLatitude:
      typeof data.labLatitude === 'number' ? data.labLatitude : undefined,
    labLongitude:
      typeof data.labLongitude === 'number' ? data.labLongitude : undefined,
    labRadiusMeters:
      typeof data.labRadiusMeters === 'number'
        ? data.labRadiusMeters
        : undefined,
  };
}

/** Mendengarkan seluruh sesi untuk satu kelas tertentu (real-time). */
export function dengarkanSesiKelasAslab(
  db: Firestore,
  kelasId: string,
  onData: (hasil: HasilMuat<SesiFirestore[]>) => void,
): () => void {
  if (!kelasId.trim()) {
    onData({ ok: true, data: [] });
    return () => {};
  }

  const rujukan = query(
    collection(db, 'sesi'),
    where('kelasId', '==', kelasId),
  );

  return onSnapshot(
    rujukan,
    (snapshot) => {
      const data = snapshot.docs
        .map((dokumen) =>
          keSesiAslab(dokumen.id, dokumen.data() as Record<string, unknown>),
        )
        .sort((a, b) =>
          `${a.tanggal}T${a.jamMulai}`.localeCompare(
            `${b.tanggal}T${b.jamMulai}`,
          ),
        );

      onData({ ok: true, data });
    },
    (galat) => {
      console.error('[KELAS] Gagal memuat:', galat);
      onData({ ok: false, pesan: pesanGalatKelas(galat) });
    },
  );
}

async function verifikasiAksesAslabKelas(
  db: Firestore,
  kelasId: string,
  aslabId?: string,
): Promise<HasilAksi | null> {
  if (!aslabId?.trim()) return null;

  const [snapUser, snapKelas] = await Promise.all([
    getDoc(doc(db, 'users', aslabId).withConverter(userConverter)),
    getDoc(doc(db, 'kelas', kelasId).withConverter(kelasConverter)),
  ]);

  if (!snapUser.exists() || snapUser.data().peran !== 'aslab') {
    return {
      ok: false,
      pesan: 'Hanya Aslab yang berwenang mengelola jadwal sesi.',
    };
  }

  if (!snapKelas.exists()) {
    return { ok: false, pesan: 'Kelas tidak ditemukan' };
  }

  if (snapKelas.data().aslabId !== aslabId) {
    return {
      ok: false,
      pesan: 'Kamu tidak memiliki akses untuk mengelola sesi kelas ini',
    };
  }

  return null;
}

/** Membuat sesi baru untuk suatu kelas oleh Aslab. */
export async function buatSesiAslab({
  db,
  kelasId,
  aslabId,
  asistenId,
  hari,
  tanggal,
  jamMulai,
  jamSelesai,
  labId,
  labNama,
  labLatitude,
  labLongitude,
  labRadiusMeters,
}: {
  db: Firestore;
  kelasId: string;
  aslabId?: string;
  asistenId: string;
  hari: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
} & DataLabSesi): Promise<HasilAksi> {
  const validasi = validasiWaktuSesi({ hari, tanggal, jamMulai, jamSelesai });
  if (!validasi.ok) return validasi;

  if (!labId?.trim() || !labNama?.trim()) {
    return { ok: false, pesan: 'Laboratorium sesi wajib dipilih' };
  }

  try {
    const galatAkses = await verifikasiAksesAslabKelas(db, kelasId, aslabId);
    if (galatAkses) return galatAkses;

    await addDoc(collection(db, 'sesi'), {
      kelasId,
      asistenId,
      hari: hari.trim(),
      tanggal,
      jamMulai,
      jamSelesai,
      status: 'belum-dibuka',
      labId: labId.trim(),
      labNama: labNama.trim(),
      ...(typeof labLatitude === 'number' ? { labLatitude } : {}),
      ...(typeof labLongitude === 'number' ? { labLongitude } : {}),
      ...(typeof labRadiusMeters === 'number' ? { labRadiusMeters } : {}),
      dibuatPada: serverTimestamp(),
    });

    return { ok: true, pesan: 'Sesi berhasil dibuat' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mengubah jadwal/lab sesi yang masih berstatus belum-dibuka oleh Aslab. */
export async function ubahSesiAslab({
  db,
  sesiId,
  aslabId,
  hari,
  tanggal,
  jamMulai,
  jamSelesai,
  labId,
  labNama,
  labLatitude,
  labLongitude,
  labRadiusMeters,
}: {
  db: Firestore;
  sesiId: string;
  aslabId?: string;
  hari: string;
  tanggal: string;
  jamMulai: string;
  jamSelesai: string;
} & DataLabSesi): Promise<HasilAksi> {
  const validasi = validasiWaktuSesi({ hari, tanggal, jamMulai, jamSelesai });
  if (!validasi.ok) return validasi;

  if (!labId?.trim() || !labNama?.trim()) {
    return { ok: false, pesan: 'Laboratorium sesi wajib dipilih' };
  }

  try {
    await runTransaction(db, async (transaksi) => {
      const rujukan = doc(db, 'sesi', sesiId);
      const dokumen = await transaksi.get(rujukan);

      if (!dokumen.exists()) {
        throw new Error('SESI_TIDAK_DITEMUKAN');
      }

      if (dokumen.data().status !== 'belum-dibuka') {
        throw new Error('SESI_TIDAK_DAPAT_DIEDIT');
      }

      if (aslabId?.trim()) {
        const kelasId = String(dokumen.data().kelasId ?? '');
        const [snapUser, snapKelas] = await Promise.all([
          transaksi.get(doc(db, 'users', aslabId).withConverter(userConverter)),
          transaksi.get(doc(db, 'kelas', kelasId).withConverter(kelasConverter)),
        ]);

        if (!snapUser.exists() || snapUser.data().peran !== 'aslab') {
          throw new Error('BUKAN_ASLAB');
        }
        if (!snapKelas.exists() || snapKelas.data().aslabId !== aslabId) {
          throw new Error('BUKAN_PENGELOLA_KELAS');
        }
      }

      transaksi.update(rujukan, {
        hari: hari.trim(),
        tanggal,
        jamMulai,
        jamSelesai,
        labId: labId.trim(),
        labNama: labNama.trim(),
        ...(typeof labLatitude === 'number' ? { labLatitude } : {}),
        ...(typeof labLongitude === 'number' ? { labLongitude } : {}),
        ...(typeof labRadiusMeters === 'number' ? { labRadiusMeters } : {}),
      });
    });

    return { ok: true, pesan: 'Sesi berhasil diperbarui' };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'BUKAN_ASLAB') {
        return {
          ok: false,
          pesan: 'Hanya Aslab yang berwenang mengelola jadwal sesi.',
        };
      }
      if (galat.message === 'BUKAN_PENGELOLA_KELAS') {
        return {
          ok: false,
          pesan: 'Kamu tidak memiliki akses untuk mengelola sesi kelas ini',
        };
      }
      if (galat.message === 'SESI_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Sesi tidak ditemukan' };
      }
      if (galat.message === 'SESI_TIDAK_DAPAT_DIEDIT') {
        return {
          ok: false,
          pesan: 'Sesi yang sudah dibuka tidak dapat diubah',
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menghapus sesi yang belum dibuka dan belum memiliki data presensi/izin. */
export async function hapusSesiAslab({
  db,
  sesiId,
  aslabId,
}: {
  db: Firestore;
  sesiId: string;
  aslabId?: string;
}): Promise<HasilAksi> {
  try {
    const [dataPresensi, dataIzin] = await Promise.all([
      getDocs(query(collection(db, 'sesi', sesiId, 'presensi'), limit(1))),
      getDocs(query(collection(db, 'sesi', sesiId, 'izin'), limit(1))),
    ]);

    if (!dataPresensi.empty || !dataIzin.empty) {
      return {
        ok: false,
        pesan:
          'Sesi tidak dapat dihapus karena masih memiliki data presensi atau izin.',
      };
    }

    await runTransaction(db, async (transaksi) => {
      const rujukan = doc(db, 'sesi', sesiId);
      const dokumen = await transaksi.get(rujukan);

      if (!dokumen.exists()) {
        throw new Error('SESI_TIDAK_DITEMUKAN');
      }

      if (dokumen.data().status !== 'belum-dibuka') {
        throw new Error('SESI_TIDAK_DAPAT_DIHAPUS');
      }

      if (aslabId?.trim()) {
        const kelasId = String(dokumen.data().kelasId ?? '');
        const [snapUser, snapKelas] = await Promise.all([
          transaksi.get(doc(db, 'users', aslabId).withConverter(userConverter)),
          transaksi.get(doc(db, 'kelas', kelasId).withConverter(kelasConverter)),
        ]);

        if (!snapUser.exists() || snapUser.data().peran !== 'aslab') {
          throw new Error('BUKAN_ASLAB');
        }
        if (!snapKelas.exists() || snapKelas.data().aslabId !== aslabId) {
          throw new Error('BUKAN_PENGELOLA_KELAS');
        }
      }

      transaksi.delete(rujukan);
    });

    return { ok: true, pesan: 'Sesi berhasil dihapus' };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'BUKAN_ASLAB') {
        return {
          ok: false,
          pesan: 'Hanya Aslab yang berwenang mengelola jadwal sesi.',
        };
      }
      if (galat.message === 'BUKAN_PENGELOLA_KELAS') {
        return {
          ok: false,
          pesan: 'Kamu tidak memiliki akses untuk mengelola sesi kelas ini',
        };
      }
      if (galat.message === 'SESI_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Sesi tidak ditemukan' };
      }
      if (galat.message === 'SESI_TIDAK_DAPAT_DIHAPUS') {
        return {
          ok: false,
          pesan: 'Sesi yang sudah dibuka tidak dapat dihapus',
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

// =========================================================
// DISTRIBUSI PRAKTIKAN OLEH ASLAB (TAHAP 4 / DHR-04)
// =========================================================

export type ProfilAnggotaKelas = {
  uid: string;
  nama: string;
  nomorInduk: string;
};

async function cariAkunByNomorInduk(
  db: Firestore,
  nomorInduk: string,
  peranDiharapkan: 'praktikan' | 'asprak',
): Promise<HasilMuat<ProfilAnggotaKelas>> {
  const nomorTrim = nomorInduk.trim();
  const cekNim = validasiNim(nomorTrim);
  if (!cekNim.ok) {
    return {
      ok: false,
      pesan:
        peranDiharapkan === 'asprak'
          ? 'Nomor induk Asprak harus 14 digit angka'
          : cekNim.pesan,
    };
  }

  const labelPeran = peranDiharapkan === 'asprak' ? 'Asprak' : 'praktikan';
  const labelNomor = peranDiharapkan === 'asprak' ? 'Nomor induk' : 'NIM';

  try {
    const snapNim = await getDoc(doc(db, 'nomorInduk', nomorTrim));
    if (!snapNim.exists()) {
      return { ok: false, pesan: `${labelNomor} ${nomorTrim} belum terdaftar` };
    }

    const uid = String(snapNim.data()?.uid ?? '').trim();
    if (!uid) {
      return {
        ok: false,
        pesan: `Data indeks ${labelNomor} ${nomorTrim} tidak valid`,
      };
    }

    const snapUser = await getDoc(
      doc(db, 'users', uid).withConverter(userConverter),
    );
    if (!snapUser.exists()) {
      return {
        ok: false,
        pesan: `Profil pengguna untuk ${labelNomor} ${nomorTrim} tidak ditemukan`,
      };
    }

    const user = snapUser.data();
    if (user.peran !== peranDiharapkan) {
      return {
        ok: false,
        pesan: `${labelNomor} ${nomorTrim} bukan akun ${labelPeran}`,
      };
    }

    return {
      ok: true,
      data: {
        uid,
        nama: user.nama,
        nomorInduk: user.nomorInduk,
      },
    };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mencari profil akun praktikan berdasarkan NIM tepat 14 digit. */
export async function cariPraktikanByNim(
  db: Firestore,
  nim: string,
): Promise<HasilMuat<ProfilAnggotaKelas>> {
  return cariAkunByNomorInduk(db, nim, 'praktikan');
}

/** Mengambil profil lengkap untuk daftar UID peserta dalam satu kelas. */
export async function ambilProfilPesertaKelas(
  db: Firestore,
  pesertaIds: string[],
): Promise<HasilMuat<ProfilAnggotaKelas[]>> {
  const uidUnik = Array.from(
    new Set(pesertaIds.map((id) => id.trim()).filter(Boolean)),
  );

  if (uidUnik.length === 0) {
    return { ok: true, data: [] };
  }

  try {
    const daftar = await Promise.all(
      uidUnik.map(async (uid) => {
        const snap = await getDoc(
          doc(db, 'users', uid).withConverter(userConverter),
        );
        if (!snap.exists()) {
          return {
            uid,
            nama: `Praktikan (${uid.slice(0, 6)})`,
            nomorInduk: '-',
          };
        }
        const data = snap.data();
        return {
          uid,
          nama: data.nama,
          nomorInduk: data.nomorInduk,
        };
      }),
    );

    daftar.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    return { ok: true, data: daftar };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menambahkan satu praktikan ke kelas berdasarkan NIM 14 digit. */
export async function tambahPesertaByNim({
  db,
  kelasId,
  nim,
}: {
  db: Firestore;
  kelasId: string;
  nim: string;
}): Promise<HasilAksi> {
  if (!kelasId.trim()) {
    return { ok: false, pesan: 'Kelas tujuan belum dipilih' };
  }

  const hasilCari = await cariPraktikanByNim(db, nim);
  if (!hasilCari.ok) {
    return hasilCari;
  }

  const praktikan = hasilCari.data;

  try {
    await runTransaction(db, async (transaksi) => {
      const refKelas = doc(db, 'kelas', kelasId).withConverter(kelasConverter);
      const snapKelas = await transaksi.get(refKelas);

      if (!snapKelas.exists()) {
        throw new Error('KELAS_TIDAK_DITEMUKAN');
      }

      const pesertaSaatIni = snapKelas.data().pesertaIds ?? [];
      if (pesertaSaatIni.includes(praktikan.uid)) {
        throw new Error('SUDAH_TERDAFTAR');
      }

      transaksi.update(refKelas, {
        pesertaIds: arrayUnion(praktikan.uid),
      });
    });

    return {
      ok: true,
      pesan: `${praktikan.nama} (${praktikan.nomorInduk}) ditambahkan ke kelas`,
    };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'KELAS_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Kelas tidak ditemukan' };
      }
      if (galat.message === 'SUDAH_TERDAFTAR') {
        return {
          ok: false,
          pesan: `${praktikan.nama} (${praktikan.nomorInduk}) sudah terdaftar di kelas ini`,
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menghapus satu praktikan dari daftar peserta kelas. */
export async function hapusPesertaKelasAslab({
  db,
  kelasId,
  praktikanUid,
}: {
  db: Firestore;
  kelasId: string;
  praktikanUid: string;
}): Promise<HasilAksi> {
  if (!kelasId.trim() || !praktikanUid.trim()) {
    return { ok: false, pesan: 'Data kelas atau praktikan tidak valid' };
  }

  try {
    await updateDoc(doc(db, 'kelas', kelasId), {
      pesertaIds: arrayRemove(praktikanUid),
    });

    return { ok: true, pesan: 'Praktikan berhasil dihapus dari kelas' };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menambahkan banyak praktikan ke kelas tujuan dari hasil review CSV secara batch. */
export async function tambahPesertaMassalByNim({
  db,
  barisDiterima,
  daftarKelas,
}: {
  db: Firestore;
  barisDiterima: BarisReviewBulk<PayloadBulkPraktikan>[];
  daftarKelas: Pick<KelasAslab, 'id' | 'nama' | 'pesertaIds'>[];
}): Promise<HasilAksi> {
  const kandidat = barisDiterima.filter((item) => item.status === 'diterima');
  if (kandidat.length === 0) {
    return {
      ok: false,
      pesan: 'Tidak ada baris berstatus diterima untuk disimpan',
    };
  }

  const kelasByNama = new Map(
    daftarKelas.map((item) => [item.nama.trim().toLowerCase(), item]),
  );

  const nimKeNomorBaris = new Map<string, number>();
  const targetPerBaris: {
    nomorBaris: number;
    nim: string;
    kelas: Pick<KelasAslab, 'id' | 'nama' | 'pesertaIds'>;
  }[] = [];

  for (const baris of kandidat) {
    const namaKelasKunci = baris.data.namaKelas.trim().toLowerCase();
    const kelasCocok = kelasByNama.get(namaKelasKunci);
    if (!kelasCocok) {
      return {
        ok: false,
        pesan: `Baris #${baris.nomorBaris}: kelas "${baris.data.namaKelas}" tidak ditemukan`,
      };
    }

    const nimTrim = baris.data.nim.trim();
    const cekNim = validasiNim(nimTrim);
    if (!cekNim.ok) {
      return {
        ok: false,
        pesan: `Baris #${baris.nomorBaris}: ${cekNim.pesan}`,
      };
    }

    if (!nimKeNomorBaris.has(nimTrim)) {
      nimKeNomorBaris.set(nimTrim, baris.nomorBaris);
    }

    targetPerBaris.push({
      nomorBaris: baris.nomorBaris,
      nim: nimTrim,
      kelas: kelasCocok,
    });
  }

  try {
    const hasilLookup = await Promise.all(
      Array.from(nimKeNomorBaris.entries()).map(async ([nim, nomorBaris]) => ({
        nim,
        nomorBaris,
        hasil: await cariPraktikanByNim(db, nim),
      })),
    );

    const nimKeUid = new Map<string, string>();
    for (const item of hasilLookup) {
      if (!item.hasil.ok) {
        return {
          ok: false,
          pesan: `Baris #${item.nomorBaris}: ${item.hasil.pesan}`,
        };
      }
      nimKeUid.set(item.nim, item.hasil.data.uid);
    }

    const tambahanPerKelas = new Map<string, Set<string>>();
    for (const baris of targetPerBaris) {
      const uid = nimKeUid.get(baris.nim);
      if (!uid) continue;

      if (baris.kelas.pesertaIds.includes(uid)) {
        continue;
      }

      const setKelas = tambahanPerKelas.get(baris.kelas.id) ?? new Set<string>();
      setKelas.add(uid);
      tambahanPerKelas.set(baris.kelas.id, setKelas);
    }

    let totalDitambahkan = 0;
    const daftarUpdate: { kelasId: string; uids: string[] }[] = [];
    for (const [kelasId, setUid] of tambahanPerKelas.entries()) {
      if (setUid.size > 0) {
        totalDitambahkan += setUid.size;
        daftarUpdate.push({ kelasId, uids: Array.from(setUid) });
      }
    }

    if (totalDitambahkan === 0) {
      return {
        ok: false,
        pesan: 'Semua praktikan pada CSV sudah terdaftar di kelas tujuan',
      };
    }

    const UKURAN_BATCH = 400;
    for (let i = 0; i < daftarUpdate.length; i += UKURAN_BATCH) {
      const batch = writeBatch(db);
      const potongan = daftarUpdate.slice(i, i + UKURAN_BATCH);
      for (const item of potongan) {
        batch.update(doc(db, 'kelas', item.kelasId), {
          pesertaIds: arrayUnion(...item.uids),
        });
      }
      await batch.commit();
    }

    return {
      ok: true,
      pesan: `${totalDitambahkan} praktikan berhasil ditambahkan ke kelas`,
    };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

// =========================================================
// PENUGASAN ASPRAK OLEH ASLAB (TAHAP 5 / DHR-05)
// =========================================================

export const MAKS_ASPRAK_PER_KELAS = 2;

export type PenugasanAsprakKelas = {
  uid: string;
  nama: string;
  nomorInduk: string;
  urutan: 1 | 2;
  status: 'aktif' | 'nonaktif';
};

/** Mencari profil akun Asprak berdasarkan nomor induk 14 digit. */
export async function cariAsprakByNomorInduk(
  db: Firestore,
  nomorInduk: string,
): Promise<HasilMuat<ProfilAnggotaKelas>> {
  return cariAkunByNomorInduk(db, nomorInduk, 'asprak');
}

/** Mengambil seluruh akun berdasarkan peran untuk dropdown distribusi. */
async function ambilDaftarAkunByPeran(
  db: Firestore,
  peran: 'praktikan' | 'asprak',
): Promise<HasilMuat<ProfilAnggotaKelas[]>> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users').withConverter(userConverter),
        where('peran', '==', peran),
      ),
    );

    const daftar = snap.docs
      .map((dok) => {
        const data = dok.data();
        return {
          uid: dok.id,
          nama: data.nama,
          nomorInduk: data.nomorInduk,
        };
      })
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

    return { ok: true, data: daftar };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mengambil seluruh akun ber-role asprak untuk dropdown penugasan tunggal. */
export async function ambilDaftarAkunAsprak(
  db: Firestore,
): Promise<HasilMuat<ProfilAnggotaKelas[]>> {
  return ambilDaftarAkunByPeran(db, 'asprak');
}

/** Mengambil seluruh akun ber-role praktikan untuk dropdown distribusi tunggal. */
export async function ambilDaftarAkunPraktikan(
  db: Firestore,
): Promise<HasilMuat<ProfilAnggotaKelas[]>> {
  return ambilDaftarAkunByPeran(db, 'praktikan');
}

/** Mendengarkan penugasan Asprak aktif secara real-time untuk daftar kelas Aslab. */
export function dengarkanPenugasanAsprakDaftarKelas(
  db: Firestore,
  kelasIds: string[],
  onData: (hasil: HasilMuat<Record<string, PenugasanAsprakKelas[]>>) => void,
): () => void {
  const idsUnik = Array.from(
    new Set(kelasIds.map((id) => id.trim()).filter(Boolean)),
  );

  if (idsUnik.length === 0) {
    onData({ ok: true, data: {} });
    return () => {};
  }

  let aktif = true;
  const profilCache = new Map<string, ProfilAnggotaKelas>();
  const hasilByKelas: Record<string, PenugasanAsprakKelas[]> = {};

  const daftarBerhenti = idsUnik.map((kelasId) => {
    const rujukan = query(
      collection(db, 'kelas', kelasId, 'penugasanAsprak'),
      where('status', '==', 'aktif'),
    );

    return onSnapshot(
      rujukan,
      (snapshot) => {
        void (async () => {
          try {
            const barisRaw = snapshot.docs.map((dok) => {
              const data = dok.data() as Record<string, unknown>;
              const uid = String(data.uid ?? dok.id);
              const urutan = data.urutan === 2 ? 2 : 1;
              return { uid, urutan };
            });

            const belumDiCache = barisRaw
              .map((item) => item.uid)
              .filter((uid) => !profilCache.has(uid));

            if (belumDiCache.length > 0) {
              await Promise.all(
                belumDiCache.map(async (uid) => {
                  const snapUser = await getDoc(
                    doc(db, 'users', uid).withConverter(userConverter),
                  );
                  if (snapUser.exists()) {
                    const user = snapUser.data();
                    profilCache.set(uid, {
                      uid,
                      nama: user.nama,
                      nomorInduk: user.nomorInduk,
                    });
                  } else {
                    profilCache.set(uid, {
                      uid,
                      nama: `Asprak (${uid.slice(0, 6)})`,
                      nomorInduk: '-',
                    });
                  }
                }),
              );
            }

            if (!aktif) return;

            hasilByKelas[kelasId] = barisRaw
              .map((item) => {
                const profil = profilCache.get(item.uid);
                return {
                  uid: item.uid,
                  nama: profil?.nama ?? `Asprak (${item.uid.slice(0, 6)})`,
                  nomorInduk: profil?.nomorInduk ?? '-',
                  urutan: item.urutan as 1 | 2,
                  status: 'aktif' as const,
                };
              })
              .sort((a, b) => a.urutan - b.urutan);

            onData({ ok: true, data: { ...hasilByKelas } });
          } catch (galat) {
            if (aktif) {
              onData({ ok: false, pesan: pesanGalatKelas(galat) });
            }
          }
        })();
      },
      (galat) => {
        if (aktif) {
          onData({ ok: false, pesan: pesanGalatKelas(galat) });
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

/** Menugaskan seorang Asprak ke kelas (maksimal 2 Asprak aktif per kelas). */
export async function tugaskanAsprakKelas({
  db,
  kelasId,
  asprakUid,
}: {
  db: Firestore;
  kelasId: string;
  asprakUid: string;
}): Promise<HasilAksi> {
  if (!kelasId.trim() || !asprakUid.trim()) {
    return { ok: false, pesan: 'Kelas dan Asprak wajib dipilih' };
  }

  try {
    const snapAktif = await getDocs(
      query(
        collection(db, 'kelas', kelasId, 'penugasanAsprak'),
        where('status', '==', 'aktif'),
      ),
    );

    if (snapAktif.docs.some((dok) => dok.id === asprakUid)) {
      return { ok: false, pesan: 'Asprak sudah aktif bertugas di kelas ini' };
    }

    if (snapAktif.size >= MAKS_ASPRAK_PER_KELAS) {
      return {
        ok: false,
        pesan: `Maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif per kelas sudah terpenuhi`,
      };
    }

    const urutanTerpakai = new Set(
      snapAktif.docs.map((dok) => dok.data().urutan as number),
    );
    const urutanTersedia: 1 | 2 = urutanTerpakai.has(1) ? 2 : 1;

    await runTransaction(db, async (transaksi) => {
      const refKelas = doc(db, 'kelas', kelasId).withConverter(kelasConverter);
      const refPenugasan = doc(
        db,
        'kelas',
        kelasId,
        'penugasanAsprak',
        asprakUid,
      );

      const [snapKelas, snapPenugasan] = await Promise.all([
        transaksi.get(refKelas),
        transaksi.get(refPenugasan),
      ]);

      if (!snapKelas.exists()) {
        throw new Error('KELAS_TIDAK_DITEMUKAN');
      }

      if (snapPenugasan.exists()) {
        if (snapPenugasan.data()?.status === 'aktif') {
          throw new Error('SUDAH_AKTIF');
        }
        transaksi.update(refPenugasan, {
          status: 'aktif',
          diperbaruiPada: serverTimestamp(),
        });
      } else {
        transaksi.set(refPenugasan, {
          asprakId: asprakUid,
          uid: asprakUid,
          kelasId,
          status: 'aktif',
          urutan: urutanTersedia,
          dibuatPada: serverTimestamp(),
        });
      }

      if (!snapKelas.data().asistenId || urutanTersedia === 1) {
        transaksi.update(refKelas, { asistenId: asprakUid });
      }
    });

    return { ok: true, pesan: 'Asprak berhasil ditugaskan ke kelas' };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'KELAS_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Kelas tidak ditemukan' };
      }
      if (galat.message === 'SUDAH_AKTIF') {
        return {
          ok: false,
          pesan: 'Asprak sudah aktif bertugas di kelas ini',
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Mencabut penugasan Asprak dari kelas dengan mengubah status menjadi nonaktif. */
export async function cabutAsprakKelas({
  db,
  kelasId,
  asprakUid,
}: {
  db: Firestore;
  kelasId: string;
  asprakUid: string;
}): Promise<HasilAksi> {
  if (!kelasId.trim() || !asprakUid.trim()) {
    return { ok: false, pesan: 'Data kelas atau Asprak tidak valid' };
  }

  try {
    const snapAktif = await getDocs(
      query(
        collection(db, 'kelas', kelasId, 'penugasanAsprak'),
        where('status', '==', 'aktif'),
      ),
    );
    const asprakPengganti = snapAktif.docs.find((dok) => dok.id !== asprakUid);

    await runTransaction(db, async (transaksi) => {
      const refKelas = doc(db, 'kelas', kelasId).withConverter(kelasConverter);
      const refPenugasan = doc(
        db,
        'kelas',
        kelasId,
        'penugasanAsprak',
        asprakUid,
      );

      const [snapKelas, snapPenugasan] = await Promise.all([
        transaksi.get(refKelas),
        transaksi.get(refPenugasan),
      ]);

      if (!snapKelas.exists() || !snapPenugasan.exists()) {
        throw new Error('PENUGASAN_TIDAK_DITEMUKAN');
      }

      transaksi.update(refPenugasan, {
        status: 'nonaktif',
        diperbaruiPada: serverTimestamp(),
        dinonaktifkanPada: serverTimestamp(),
      });

      if (snapKelas.data().asistenId === asprakUid) {
        transaksi.update(refKelas, {
          asistenId: asprakPengganti?.id ?? '',
        });
      }
    });

    return { ok: true, pesan: 'Penugasan Asprak berhasil dicabut' };
  } catch (galat) {
    if (
      galat instanceof Error &&
      galat.message === 'PENUGASAN_TIDAK_DITEMUKAN'
    ) {
      return { ok: false, pesan: 'Data penugasan Asprak tidak ditemukan' };
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Menugaskan banyak Asprak ke kelas dari hasil review CSV secara tervalidasi. */
export async function tugaskanAsprakMassal({
  db,
  barisDiterima,
  daftarKelas,
  penugasanByKelas,
}: {
  db: Firestore;
  barisDiterima: BarisReviewBulk<PayloadBulkAsprak>[];
  daftarKelas: Pick<KelasAslab, 'id' | 'nama'>[];
  penugasanByKelas: Record<string, PenugasanAsprakKelas[]>;
}): Promise<HasilAksi> {
  const kandidat = barisDiterima.filter((item) => item.status === 'diterima');
  if (kandidat.length === 0) {
    return {
      ok: false,
      pesan: 'Tidak ada baris berstatus diterima untuk disimpan',
    };
  }

  const kelasByNama = new Map(
    daftarKelas.map((item) => [item.nama.trim().toLowerCase(), item]),
  );

  const nomorKeBaris = new Map<string, number>();
  const targetPerBaris: {
    nomorBaris: number;
    nomorInduk: string;
    kelas: Pick<KelasAslab, 'id' | 'nama'>;
  }[] = [];

  for (const baris of kandidat) {
    const kelasCocok = kelasByNama.get(baris.data.namaKelas.trim().toLowerCase());
    if (!kelasCocok) {
      return {
        ok: false,
        pesan: `Baris #${baris.nomorBaris}: kelas "${baris.data.namaKelas}" tidak ditemukan`,
      };
    }

    const nomorTrim = baris.data.nomorInduk.trim();
    const cekNim = validasiNim(nomorTrim);
    if (!cekNim.ok) {
      return {
        ok: false,
        pesan: `Baris #${baris.nomorBaris}: nomor induk Asprak harus 14 digit angka`,
      };
    }

    if (!nomorKeBaris.has(nomorTrim)) {
      nomorKeBaris.set(nomorTrim, baris.nomorBaris);
    }

    targetPerBaris.push({
      nomorBaris: baris.nomorBaris,
      nomorInduk: nomorTrim,
      kelas: kelasCocok,
    });
  }

  try {
    const hasilLookup = await Promise.all(
      Array.from(nomorKeBaris.entries()).map(
        async ([nomorInduk, nomorBaris]) => ({
          nomorInduk,
          nomorBaris,
          hasil: await cariAsprakByNomorInduk(db, nomorInduk),
        }),
      ),
    );

    const nomorKeUid = new Map<string, string>();
    for (const item of hasilLookup) {
      if (!item.hasil.ok) {
        return {
          ok: false,
          pesan: `Baris #${item.nomorBaris}: ${item.hasil.pesan}`,
        };
      }
      nomorKeUid.set(item.nomorInduk, item.hasil.data.uid);
    }

    const tambahanPerKelas = new Map<string, Set<string>>();
    const antreanSiap: { kelasId: string; asprakUid: string }[] = [];

    for (const baris of targetPerBaris) {
      const uid = nomorKeUid.get(baris.nomorInduk);
      if (!uid) continue;

      const aktifSaatIni = penugasanByKelas[baris.kelas.id] ?? [];
      if (aktifSaatIni.some((item) => item.uid === uid)) {
        continue;
      }

      const setBaru = tambahanPerKelas.get(baris.kelas.id) ?? new Set<string>();
      if (setBaru.has(uid)) {
        continue;
      }

      if (aktifSaatIni.length + setBaru.size + 1 > MAKS_ASPRAK_PER_KELAS) {
        return {
          ok: false,
          pesan: `Baris #${baris.nomorBaris}: kelas "${baris.kelas.nama}" melebihi batas maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif`,
        };
      }

      setBaru.add(uid);
      tambahanPerKelas.set(baris.kelas.id, setBaru);
      antreanSiap.push({ kelasId: baris.kelas.id, asprakUid: uid });
    }

    if (antreanSiap.length === 0) {
      return {
        ok: false,
        pesan: 'Semua Asprak pada CSV sudah aktif bertugas di kelas tujuan',
      };
    }

    for (const item of antreanSiap) {
      const hasil = await tugaskanAsprakKelas({
        db,
        kelasId: item.kelasId,
        asprakUid: item.asprakUid,
      });
      if (!hasil.ok) {
        return hasil;
      }
    }

    return {
      ok: true,
      pesan: `${antreanSiap.length} penugasan Asprak berhasil disimpan`,
    };
  } catch (galat) {
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

// =========================================================
// PERPINDAHAN ANGGOTA ANTARKELAS OLEH ASLAB (TAHAP 6 / DHR-08)
// =========================================================

/** Memindahkan seorang praktikan antarkelas pada mata kuliah yang sama secara atomik. */
export async function pindahkanPraktikanAntarKelas({
  db,
  dariKelasId,
  keKelasId,
  praktikanUid,
}: {
  db: Firestore;
  dariKelasId: string;
  keKelasId: string;
  praktikanUid: string;
}): Promise<HasilAksi> {
  const dariId = dariKelasId.trim();
  const keId = keKelasId.trim();
  const uid = praktikanUid.trim();

  if (!dariId || !keId || !uid) {
    return {
      ok: false,
      pesan: 'Kelas asal, kelas tujuan, dan praktikan wajib dipilih',
    };
  }

  if (dariId === keId) {
    return {
      ok: false,
      pesan: 'Kelas asal dan kelas tujuan tidak boleh sama',
    };
  }

  try {
    await runTransaction(db, async (transaksi) => {
      const refAsal = doc(db, 'kelas', dariId).withConverter(kelasConverter);
      const refTujuan = doc(db, 'kelas', keId).withConverter(kelasConverter);

      const [snapAsal, snapTujuan] = await Promise.all([
        transaksi.get(refAsal),
        transaksi.get(refTujuan),
      ]);

      if (!snapAsal.exists() || !snapTujuan.exists()) {
        throw new Error('KELAS_TIDAK_DITEMUKAN');
      }

      const dataAsal = snapAsal.data();
      const dataTujuan = snapTujuan.data();

      if (dataAsal.mataKuliahId !== dataTujuan.mataKuliahId) {
        throw new Error('MATKUL_TIDAK_SAMA');
      }

      if (!dataAsal.pesertaIds.includes(uid)) {
        throw new Error('PRAKTIKAN_TIDAK_DI_ASAL');
      }

      if (dataTujuan.pesertaIds.includes(uid)) {
        throw new Error('PRAKTIKAN_SUDAH_DI_TUJUAN');
      }

      transaksi.update(refAsal, {
        pesertaIds: arrayRemove(uid),
      });
      transaksi.update(refTujuan, {
        pesertaIds: arrayUnion(uid),
      });
    });

    return {
      ok: true,
      pesan: 'Praktikan berhasil dipindahkan ke kelas tujuan',
    };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'KELAS_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Kelas asal atau tujuan tidak ditemukan' };
      }
      if (galat.message === 'MATKUL_TIDAK_SAMA') {
        return {
          ok: false,
          pesan: 'Perpindahan hanya diperbolehkan pada mata kuliah yang sama',
        };
      }
      if (galat.message === 'PRAKTIKAN_TIDAK_DI_ASAL') {
        return {
          ok: false,
          pesan: 'Praktikan tidak terdaftar di kelas asal',
        };
      }
      if (galat.message === 'PRAKTIKAN_SUDAH_DI_TUJUAN') {
        return {
          ok: false,
          pesan: 'Praktikan sudah terdaftar di kelas tujuan',
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}

/** Memindahkan seorang Asprak aktif antarkelas pada mata kuliah yang sama secara atomik. */
export async function pindahkanAsprakAntarKelas({
  db,
  dariKelasId,
  keKelasId,
  asprakUid,
}: {
  db: Firestore;
  dariKelasId: string;
  keKelasId: string;
  asprakUid: string;
}): Promise<HasilAksi> {
  const dariId = dariKelasId.trim();
  const keId = keKelasId.trim();
  const uid = asprakUid.trim();

  if (!dariId || !keId || !uid) {
    return {
      ok: false,
      pesan: 'Kelas asal, kelas tujuan, dan Asprak wajib dipilih',
    };
  }

  if (dariId === keId) {
    return {
      ok: false,
      pesan: 'Kelas asal dan kelas tujuan tidak boleh sama',
    };
  }

  try {
    const [snapAktifTujuan, snapAktifAsal] = await Promise.all([
      getDocs(
        query(
          collection(db, 'kelas', keId, 'penugasanAsprak'),
          where('status', '==', 'aktif'),
        ),
      ),
      getDocs(
        query(
          collection(db, 'kelas', dariId, 'penugasanAsprak'),
          where('status', '==', 'aktif'),
        ),
      ),
    ]);

    if (snapAktifTujuan.docs.some((dok) => dok.id === uid)) {
      return {
        ok: false,
        pesan: 'Asprak sudah aktif bertugas di kelas tujuan',
      };
    }

    if (snapAktifTujuan.size >= MAKS_ASPRAK_PER_KELAS) {
      return {
        ok: false,
        pesan: `Kelas tujuan sudah memiliki maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif`,
      };
    }

    const urutanTerpakai = new Set(
      snapAktifTujuan.docs.map((dok) => dok.data().urutan as number),
    );
    const urutanTersedia: 1 | 2 = urutanTerpakai.has(1) ? 2 : 1;
    const asprakPenggantiAsal = snapAktifAsal.docs.find((dok) => dok.id !== uid);

    await runTransaction(db, async (transaksi) => {
      const refKelasAsal = doc(db, 'kelas', dariId).withConverter(kelasConverter);
      const refKelasTujuan = doc(db, 'kelas', keId).withConverter(kelasConverter);
      const refPenugasanAsal = doc(
        db,
        'kelas',
        dariId,
        'penugasanAsprak',
        uid,
      );
      const refPenugasanTujuan = doc(
        db,
        'kelas',
        keId,
        'penugasanAsprak',
        uid,
      );

      const [
        snapKelasAsal,
        snapKelasTujuan,
        snapPenugasanAsal,
        snapPenugasanTujuan,
      ] = await Promise.all([
        transaksi.get(refKelasAsal),
        transaksi.get(refKelasTujuan),
        transaksi.get(refPenugasanAsal),
        transaksi.get(refPenugasanTujuan),
      ]);

      if (!snapKelasAsal.exists() || !snapKelasTujuan.exists()) {
        throw new Error('KELAS_TIDAK_DITEMUKAN');
      }

      if (
        snapKelasAsal.data().mataKuliahId !==
        snapKelasTujuan.data().mataKuliahId
      ) {
        throw new Error('MATKUL_TIDAK_SAMA');
      }

      if (
        !snapPenugasanAsal.exists() ||
        snapPenugasanAsal.data()?.status !== 'aktif'
      ) {
        throw new Error('ASPRAK_TIDAK_AKTIF_ASAL');
      }

      if (
        snapPenugasanTujuan.exists() &&
        snapPenugasanTujuan.data()?.status === 'aktif'
      ) {
        throw new Error('SUDAH_AKTIF_TUJUAN');
      }

      transaksi.update(refPenugasanAsal, {
        status: 'nonaktif',
        diperbaruiPada: serverTimestamp(),
        dinonaktifkanPada: serverTimestamp(),
      });

      if (snapKelasAsal.data().asistenId === uid) {
        transaksi.update(refKelasAsal, {
          asistenId: asprakPenggantiAsal?.id ?? '',
        });
      }

      if (snapPenugasanTujuan.exists()) {
        transaksi.update(refPenugasanTujuan, {
          status: 'aktif',
          diperbaruiPada: serverTimestamp(),
        });
      } else {
        transaksi.set(refPenugasanTujuan, {
          asprakId: uid,
          uid,
          kelasId: keId,
          status: 'aktif',
          urutan: urutanTersedia,
          dibuatPada: serverTimestamp(),
        });
      }

      if (!snapKelasTujuan.data().asistenId || urutanTersedia === 1) {
        transaksi.update(refKelasTujuan, { asistenId: uid });
      }
    });

    return {
      ok: true,
      pesan: 'Asprak berhasil dipindahkan ke kelas tujuan',
    };
  } catch (galat) {
    if (galat instanceof Error) {
      if (galat.message === 'KELAS_TIDAK_DITEMUKAN') {
        return { ok: false, pesan: 'Kelas asal atau tujuan tidak ditemukan' };
      }
      if (galat.message === 'MATKUL_TIDAK_SAMA') {
        return {
          ok: false,
          pesan: 'Perpindahan hanya diperbolehkan pada mata kuliah yang sama',
        };
      }
      if (galat.message === 'ASPRAK_TIDAK_AKTIF_ASAL') {
        return {
          ok: false,
          pesan: 'Asprak tidak berstatus aktif di kelas asal',
        };
      }
      if (galat.message === 'SUDAH_AKTIF_TUJUAN') {
        return {
          ok: false,
          pesan: 'Asprak sudah aktif bertugas di kelas tujuan',
        };
      }
    }
    return { ok: false, pesan: pesanGalatKelas(galat) };
  }
}
