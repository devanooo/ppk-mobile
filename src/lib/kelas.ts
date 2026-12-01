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

import { kelasConverter, mataKuliahConverter } from '@/lib/konversi';
import type { Laboratorium } from '@/lib/laboratorium';
import {
  validasiWaktuSesi,
  type DataLabSesi,
  type SesiFirestore,
} from '@/lib/sesi';
import {
  buatNamaKelasMatkul,
  type BarisReviewBulk,
  type PayloadBulkKelas,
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
      onData({ ok: false, pesan: pesanGalatKelas(galat) });
    },
  );
}

/** Membuat sesi baru untuk suatu kelas oleh Aslab. */
export async function buatSesiAslab({
  db,
  kelasId,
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
}: {
  db: Firestore;
  sesiId: string;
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

      transaksi.delete(rujukan);
    });

    return { ok: true, pesan: 'Sesi berhasil dihapus' };
  } catch (galat) {
    if (galat instanceof Error) {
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
