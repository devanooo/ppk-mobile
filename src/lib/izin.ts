
/**
 * Lapisan akses dokumen izin di Firestore (T-038).
 *
 * Collection:
 *   sesi/{sesiId}/izin/{uid}
 *
 * Ketika izin disetujui, dokumen presensi praktikan juga diberi
 * statusKehadiran = 'excused-absence' dalam transaksi yang sama,
 * selama praktikan belum memiliki dokumen presensi.
 */

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';

import type {
  Izin,
  IzinDokumen,
  KategoriPengajuan,
  KlasifikasiStatus,
  StatusIzin,
} from '@/features/izin/types';
import { izinConverter } from '@/lib/konversi';
import type { IzinFirestore } from '@/types/firestore';

import { klasifikasiAlasan } from './ai';
import type { HasilKlasifikasi } from './ai-pemetaan';
import {
  PESAN_IZIN,
  bolehDiklasifikasiUlang,
  bolehDiputuskan,
  pesanDariGalat,
  validasiAlasan,
  validasiKategori,
} from './izin-aturan';

export {
  PANJANG_ALASAN,
  PESAN_IZIN,
  bolehDiajukan,
  bolehDiklasifikasiUlang,
  bolehDiputuskan,
  pesanDariGalat,
  validasiAlasan,
} from './izin-aturan';

export type HasilMuat<T> =
  | { ok: true; data: T }
  | { ok: false; pesan: string };

function keTanggal(nilai: unknown): Date | undefined {
  if (!nilai) return undefined;
  if (nilai instanceof Date) return nilai;

  const kandidat = nilai as { toDate?: () => Date };

  return typeof kandidat.toDate === 'function'
    ? kandidat.toDate()
    : undefined;
}

function keIzin(
  sesiId: string,
  id: string,
  data: IzinFirestore,
): Izin {
  const hasilAnalisisAi = data.hasilAnalisisAi;
  const dianalisisPada = keTanggal(hasilAnalisisAi?.dianalisisPada);

  return {
    id,
    sesiId,
    praktikanId: data.praktikanId,
    alasan: data.alasan,
    kategori: bacaKategori((data as { kategori?: unknown }).kategori),
    status: data.status,
    kategoriAi: (data as { kategoriAi?: string }).kategoriAi,
    klasifikasiStatus: data.klasifikasiStatus,
    hasilAnalisisAi: hasilAnalisisAi
      ? {
          label: hasilAnalisisAi.label,
          ...(typeof hasilAnalisisAi.skor === 'number'
            ? { skor: hasilAnalisisAi.skor }
            : {}),
          ...(hasilAnalisisAi.ringkasan
            ? { ringkasan: hasilAnalisisAi.ringkasan }
            : {}),
          ...(hasilAnalisisAi.model
            ? { model: hasilAnalisisAi.model }
            : {}),
          ...(dianalisisPada ? { dianalisisPada } : {}),
        }
      : undefined,
    diprosesPada: dianalisisPada,
    dibuatPada: keTanggal(data.dibuatPada) ?? new Date(0),
    diputuskanPada: keTanggal(data.diputuskanPada),
    diputuskanOleh: data.diputuskanOleh,
  };
}

function bacaKategori(nilai: unknown): KategoriPengajuan | undefined {
  if (nilai === 'izin' || nilai === 'sakit' || nilai === 'alpha') {
    return nilai;
  }

  return undefined;
}

export function rujukanIzinSesi(db: Firestore, sesiId: string) {
  return collection(db, 'sesi', sesiId, 'izin')
    .withConverter(izinConverter);
}

function rujukanIzinPraktikan(
  db: Firestore,
  sesiId: string,
  praktikanId: string,
) {
  return doc(db, 'sesi', sesiId, 'izin', praktikanId)
    .withConverter(izinConverter);
}

/**
 * Mendengarkan seluruh izin pada satu sesi.
 */
export function dengarkanIzinSesi(
  db: Firestore,
  sesiId: string,
  onData: (hasil: HasilMuat<Izin[]>) => void,
): () => void {
  return onSnapshot(
    rujukanIzinSesi(db, sesiId),
    (snapshot) => {
      const data = snapshot.docs.map((dokumen) =>
        keIzin(sesiId, dokumen.id, dokumen.data()),
      );

      onData({ ok: true, data });
    },
    (galat) => {
      onData({
        ok: false,
        pesan: pesanDariGalat(galat),
      });
    },
  );
}

/**
 * Mendengarkan izin milik satu praktikan lintas sesi.
 */
export function dengarkanIzinSaya(
  db: Firestore,
  praktikanId: string,
  sesiIds: string[],
  onData: (hasil: HasilMuat<Izin[]>) => void,
): () => void {
  const terkumpul = new Map<string, Izin>();
  let gagal = false;

  const kirim = () => {
    if (!gagal) {
      onData({
        ok: true,
        data: [...terkumpul.values()],
      });
    }
  };

  const pembersih = sesiIds.map((sesiId) =>
    onSnapshot(
      rujukanIzinPraktikan(db, sesiId, praktikanId),
      (snapshot) => {
        if (snapshot.exists()) {
          terkumpul.set(
            sesiId,
            keIzin(sesiId, snapshot.id, snapshot.data()),
          );
        } else {
          terkumpul.delete(sesiId);
        }

        kirim();
      },
      (galat) => {
        gagal = true;
        onData({
          ok: false,
          pesan: pesanDariGalat(galat),
        });
      },
    ),
  );

  return () => {
    pembersih.forEach((bersihkan) => bersihkan());
  };
}

/**
 * Menyimpan pengajuan izin baru.
 * ID dokumen menggunakan UID praktikan.
 */
export async function ajukanIzin({
  db,
  sesiId,
  praktikanId,
  alasan,
  kategori,
}: {
  db: Firestore;
  sesiId: string;
  praktikanId: string;
  alasan: string;
  kategori: KategoriPengajuan;
}): Promise<{ ok: boolean; pesan: string }> {
  const validasi = validasiAlasan(alasan);

  if (!validasi.ok) return validasi;

  const validasiKat = validasiKategori(kategori);

  if (!validasiKat.ok) return validasiKat;

  try {
    const rujukan = doc(
      db,
      'sesi',
      sesiId,
      'izin',
      praktikanId,
    );

    const rujukanPresensi = doc(
      db,
      'sesi',
      sesiId,
      'presensi',
      praktikanId,
    );

    const hasilTransaksi = await runTransaction(
      db,
      async (transaksi) => {
        const [presensi, lama] = await Promise.all([
          transaksi.get(rujukanPresensi),
          transaksi.get(rujukan),
        ]);

        if (presensi.exists()) return 'presensi' as const;
        if (lama.exists()) return 'ganda' as const;

        const dokumen: IzinDokumen = {
          praktikanId,
          alasan: alasan.trim(),
          kategori,
          status: 'menunggu',
          klasifikasiStatus: 'menunggu',
          dibuatPada: serverTimestamp() as unknown as Date,
        };

        transaksi.set(rujukan, dokumen);

        return null;
      },
    );

    if (hasilTransaksi === 'presensi') {
      return {
        ok: false,
        pesan: PESAN_IZIN.sudahPresensi,
      };
    }

    if (hasilTransaksi === 'ganda') {
      return {
        ok: false,
        pesan: PESAN_IZIN.pengajuanGanda,
      };
    }

    return {
      ok: true,
      pesan: 'Pengajuan izin terkirim',
    };
  } catch (galat) {
    if ((galat as { code?: string })?.code === 'already-exists') {
      return {
        ok: false,
        pesan: PESAN_IZIN.pengajuanGanda,
      };
    }

    return {
      ok: false,
      pesan: pesanDariGalat(
        galat,
        PESAN_IZIN.gagalSimpan,
      ),
    };
  }
}

/**
 * Menyimpan keputusan Asprak.
 *
 * Jika disetujui:
 * - Status dokumen izin menjadi disetujui.
 * - Jika belum ada dokumen presensi, dibuat status excused-absence.
 * - Jika sudah ada dokumen presensi, status kehadiran dipertahankan.
 *
 * Jika ditolak:
 * - Hanya dokumen izin yang diperbarui.
 */
export async function putuskanIzin({
  db,
  sesiId,
  praktikanId,
  keputusan,
  asistenId,
}: {
  db: Firestore;
  sesiId: string;
  praktikanId: string;
  keputusan: 'disetujui' | 'ditolak';
  asistenId: string;
}): Promise<{ ok: boolean; pesan: string }> {
  try {
    const rujukanIzin = doc(
      db,
      'sesi',
      sesiId,
      'izin',
      praktikanId,
    );

    const rujukanPresensi = doc(
      db,
      'sesi',
      sesiId,
      'presensi',
      praktikanId,
    );

    const hasil = await runTransaction(
      db,
      async (transaksi) => {
        const [sekarang, presensi] = await Promise.all([
          transaksi.get(rujukanIzin),
          transaksi.get(rujukanPresensi),
        ]);

        if (!sekarang.exists()) {
          return PESAN_IZIN.izinTidakDitemukan;
        }

        const data = sekarang.data() as {
          status?: StatusIzin;
        };

        const boleh = bolehDiputuskan(
          data.status ?? 'menunggu',
        );

        if (!boleh.ok) {
          return boleh.pesan;
        }

        transaksi.update(rujukanIzin, {
          status: keputusan,
          diputuskanPada: serverTimestamp(),
          diputuskanOleh: asistenId,
        });

        if (keputusan === 'disetujui' && !presensi.exists()) {
          transaksi.set(
            rujukanPresensi,
            {
              praktikanId,
              statusKehadiran: 'excused-absence',
            },
            { merge: true },
          );
        }

        return undefined;
      },
    );

    if (hasil) {
      return {
        ok: false,
        pesan: hasil,
      };
    }

    return {
      ok: true,
      pesan:
        keputusan === 'disetujui'
          ? 'Pengajuan izin disetujui'
          : 'Pengajuan izin ditolak',
    };
  } catch (galat) {
    return {
      ok: false,
      pesan: pesanDariGalat(
        galat,
        PESAN_IZIN.gagalPutuskan,
      ),
    };
  }
}

/**
 * Menyimpan hasil klasifikasi AI.
 * Hasil analisis mengikuti struktur Firestore terbaru.
 */
export async function simpanHasilKlasifikasi({
  db,
  sesiId,
  praktikanId,
  kategoriAi,
  klasifikasiStatus,
}: {
  db: Firestore;
  sesiId: string;
  praktikanId: string;
  kategoriAi?: string;
  klasifikasiStatus: KlasifikasiStatus;
}): Promise<{ ok: boolean; pesan: string }> {
  try {
    // hasilAnalisisAi ditulis backend (sprint-4.md §9.7); klien tidak menimpanya.
    // Klien hanya menulis kategoriAi dan klasifikasiStatus.
    await updateDoc(
      doc(db, 'sesi', sesiId, 'izin', praktikanId),
      {
        ...(kategoriAi ? { kategoriAi } : {}),
        klasifikasiStatus,
      },
    );

    return {
      ok: true,
      pesan:
        klasifikasiStatus === 'selesai'
          ? 'Alasan berhasil diklasifikasikan'
          : 'Klasifikasi AI gagal',
    };
  } catch (galat) {
    return {
      ok: false,
      pesan: pesanDariGalat(
        galat,
        PESAN_IZIN.gagalKlasifikasi,
      ),
    };
  }
}

/**
 * Mengulang klasifikasi untuk pengajuan yang sudah tersimpan.
 */
export async function klasifikasiUlangIzin({
  db,
  sesiId,
  praktikanId,
}: {
  db: Firestore;
  sesiId: string;
  praktikanId: string;
}): Promise<HasilKlasifikasi> {
  try {
    const dokumen = await getDoc(
      doc(db, 'sesi', sesiId, 'izin', praktikanId),
    );

    if (!dokumen.exists()) {
      return {
        ok: false,
        pesan: PESAN_IZIN.izinTidakDitemukan,
      };
    }

    const data = dokumen.data() as IzinDokumen;

    const boleh = bolehDiklasifikasiUlang(data.status);

    if (!boleh.ok) {
      return {
        ok: false,
        pesan: boleh.pesan,
      };
    }

    const hasil = await klasifikasiAlasan(data.alasan, {
      sesiId,
      praktikanId,
    });

    const simpan = await simpanHasilKlasifikasi({
      db,
      sesiId,
      praktikanId,
      kategoriAi: hasil.ok ? hasil.kategori : undefined,
      klasifikasiStatus: hasil.ok ? 'selesai' : 'gagal',
    });

    if (!simpan.ok) {
      return {
        ok: false,
        pesan: simpan.pesan,
      };
    }

    return hasil;
  } catch (galat) {
    return {
      ok: false,
      pesan: pesanDariGalat(
        galat,
        PESAN_IZIN.gagalKlasifikasi,
      ),
    };
  }
}
