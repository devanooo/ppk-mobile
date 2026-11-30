import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { HasilAksi } from '@/lib/kelas';
import {
  MAKS_ASPRAK_PER_KELAS,
  buatNamaKelasMatkul,
  type AnggotaKelas,
  type BarisReviewBulk,
  type KelasAslab,
  type MataKuliahMaster,
  type PayloadBulkAsprak,
  type PayloadBulkKelas,
  type PayloadBulkPraktikan,
  type RiwayatKeuanganLab,
  type RuangLab,
  type SesiMonitoring,
} from '@/lib/laboratorium';
import { validasiNim } from '@/lib/validasi';

const MATKUL_AWAL: MataKuliahMaster[] = [
  { id: 'mk-daspro', kode: 'IF101', nama: 'Dasar Pemrograman' },
];

const RUANG_LAB_AWAL: RuangLab[] = [
  {
    id: 'lab_ap',
    code: 'LAB_AP',
    name: 'Lab AP',
    building: 'Gedung E',
    floor: 2,
    latitude: -7.05182,
    longitude: 110.44012,
    radiusMeters: 35,
    cakupanLokasi: 'dalam-radius',
    batasKeterlambatanMenit: 15,
    jamMinimalBukaSesi: '07:00',
    jamMaksimalBukaSesi: '21:00',
    isActive: true,
  },
  {
    id: 'lab_b',
    code: 'LAB_B',
    name: 'Lab B',
    building: 'Gedung E',
    floor: 2,
    latitude: -7.05195,
    longitude: 110.44028,
    radiusMeters: 35,
    cakupanLokasi: 'dalam-radius',
    batasKeterlambatanMenit: 15,
    jamMinimalBukaSesi: '07:00',
    jamMaksimalBukaSesi: '21:00',
    isActive: true,
  },
  {
    id: 'lab_c',
    code: 'LAB_C',
    name: 'Lab C',
    building: 'Gedung E',
    floor: 3,
    latitude: -7.05204,
    longitude: 110.44041,
    radiusMeters: 40,
    cakupanLokasi: 'dalam-radius',
    batasKeterlambatanMenit: 15,
    jamMinimalBukaSesi: '07:00',
    jamMaksimalBukaSesi: '21:00',
    isActive: true,
  },
  {
    id: 'lab_d',
    code: 'LAB_D',
    name: 'Lab D',
    building: 'Gedung E',
    floor: 3,
    latitude: -7.05218,
    longitude: 110.44055,
    radiusMeters: 40,
    cakupanLokasi: 'bebas-lokasi',
    batasKeterlambatanMenit: 15,
    jamMinimalBukaSesi: '07:00',
    jamMaksimalBukaSesi: '21:00',
    isActive: true,
  },
];

const ASPRAK_MASTER: AnggotaKelas[] = [
  { uid: 'asp-1', nama: 'Bagas Aditya', nomorInduk: 'ASP-001', peran: 'asprak' },
  { uid: 'asp-2', nama: 'Citra Lestari', nomorInduk: 'ASP-002', peran: 'asprak' },
  { uid: 'asp-3', nama: 'Bima Sakti', nomorInduk: 'ASP-003', peran: 'asprak' },
  { uid: 'asp-4', nama: 'Larasati', nomorInduk: 'ASP-004', peran: 'asprak' },
  { uid: 'asp-5', nama: 'Fajar Nugroho', nomorInduk: 'ASP-005', peran: 'asprak' },
];

const KELAS_AWAL: KelasAslab[] = [
  {
    id: 'kls-daspro-a',
    kodeKelas: 'Kelas A',
    nama: 'Dasar Pemrograman - Kelas A',
    mataKuliahId: 'mk-daspro',
    mataKuliahNama: 'Dasar Pemrograman',
    labId: 'lab_ap',
    labNama: 'Lab AP',
    asprakList: [ASPRAK_MASTER[0], ASPRAK_MASTER[1]],
    pesertaList: [
      { uid: 'prk-1', nama: 'Andi Wijaya', nomorInduk: '24060123140011', peran: 'praktikan' },
      { uid: 'prk-2', nama: 'Bella Kusuma', nomorInduk: '24060123140012', peran: 'praktikan' },
      { uid: 'prk-3', nama: 'Dimas Saputra', nomorInduk: '24060123140013', peran: 'praktikan' },
    ],
  },
  {
    id: 'kls-daspro-b',
    kodeKelas: 'Kelas B',
    nama: 'Dasar Pemrograman - Kelas B',
    mataKuliahId: 'mk-daspro',
    mataKuliahNama: 'Dasar Pemrograman',
    labId: 'lab_b',
    labNama: 'Lab B',
    asprakList: [ASPRAK_MASTER[2]],
    pesertaList: [
      { uid: 'prk-4', nama: 'Eka Prasetyo', nomorInduk: '24060123140014', peran: 'praktikan' },
      { uid: 'prk-5', nama: 'Fitri Handayani', nomorInduk: '24060123140015', peran: 'praktikan' },
    ],
  },
];

const SESI_AWAL: SesiMonitoring[] = [
  {
    id: 'sesi-1',
    kelasId: 'kls-daspro-a',
    kelasNama: 'Dasar Pemrograman - Kelas A',
    labId: 'lab_ap',
    labNama: 'Lab AP',
    tanggal: '2026-12-01',
    hari: 'Selasa',
    jamMulai: '08:00',
    jamSelesai: '10:00',
    status: 'dibuka',
    asprakNama: 'Bagas Aditya, Citra Lestari',
    jumlahHadir: 2,
    jumlahPeserta: 3,
    rentang: ['hari', 'minggu', 'bulan'],
  },
  {
    id: 'sesi-2',
    kelasId: 'kls-daspro-b',
    kelasNama: 'Dasar Pemrograman - Kelas B',
    labId: 'lab_b',
    labNama: 'Lab B',
    tanggal: '2026-12-02',
    hari: 'Rabu',
    jamMulai: '13:00',
    jamSelesai: '15:00',
    status: 'belum-dibuka',
    asprakNama: 'Bima Sakti',
    jumlahHadir: 0,
    jumlahPeserta: 2,
    rentang: ['minggu', 'bulan'],
  },
  {
    id: 'sesi-3',
    kelasId: 'kls-daspro-a',
    kelasNama: 'Dasar Pemrograman - Kelas A',
    labId: 'lab_ap',
    labNama: 'Lab AP',
    tanggal: '2026-11-24',
    hari: 'Selasa',
    jamMulai: '08:00',
    jamSelesai: '10:00',
    status: 'ditutup',
    asprakNama: 'Bagas Aditya, Citra Lestari',
    jumlahHadir: 3,
    jumlahPeserta: 3,
    rentang: ['bulan'],
  },
];

const KEUANGAN_AWAL: RiwayatKeuanganLab[] = [
  {
    id: 'keu-1',
    tagihanId: 'TGH-2026-001',
    praktikanNama: 'Dimas Saputra',
    praktikanNim: '24060123140013',
    kelasNama: 'Dasar Pemrograman - Kelas A',
    labId: 'lab_ap',
    labNama: 'Lab AP',
    tanggal: '2026-12-01 08:22',
    nominal: 10000,
    status: 'dibayar',
    rentang: ['hari', 'minggu', 'bulan'],
  },
  {
    id: 'keu-2',
    tagihanId: 'TGH-2026-002',
    praktikanNama: 'Fitri Handayani',
    praktikanNim: '24060123140015',
    kelasNama: 'Dasar Pemrograman - Kelas B',
    labId: 'lab_b',
    labNama: 'Lab B',
    tanggal: '2026-11-29 13:19',
    nominal: 10000,
    status: 'pending',
    rentang: ['minggu', 'bulan'],
  },
  {
    id: 'keu-3',
    tagihanId: 'TGH-2026-003',
    praktikanNama: 'Bella Kusuma',
    praktikanNim: '24060123140012',
    kelasNama: 'Dasar Pemrograman - Kelas A',
    labId: 'lab_ap',
    labNama: 'Lab AP',
    tanggal: '2026-11-18 08:25',
    nominal: 10000,
    status: 'belum-dibayar',
    rentang: ['bulan'],
  },
];

type AslabPreviewContextValue = {
  matkulList: MataKuliahMaster[];
  ruangLabList: RuangLab[];
  kelasList: KelasAslab[];
  asprakMaster: AnggotaKelas[];
  sesiList: SesiMonitoring[];
  keuanganList: RiwayatKeuanganLab[];
  perbaruiRuangLab: (labId: string, perubahan: Partial<RuangLab>) => HasilAksi;
  tambahKelasTunggal: (input: {
    mataKuliahId: string;
    namaKelas: string;
    labId: string;
  }) => HasilAksi;
  ubahKelas: (
    kelasId: string,
    input: { namaKelas: string; labId: string },
  ) => HasilAksi;
  simpanBulkKelas: (baris: BarisReviewBulk<PayloadBulkKelas>[]) => HasilAksi;
  tambahPraktikanTunggal: (input: {
    kelasId: string;
    nim: string;
    nama: string;
  }) => HasilAksi;
  hapusPraktikan: (kelasId: string, uid: string) => HasilAksi;
  simpanBulkPraktikan: (
    baris: BarisReviewBulk<PayloadBulkPraktikan>[],
  ) => HasilAksi;
  tugaskanAsprak: (input: {
    kelasId: string;
    nomorInduk: string;
    nama: string;
  }) => HasilAksi;
  cabutAsprak: (kelasId: string, uid: string) => HasilAksi;
  simpanBulkAsprak: (baris: BarisReviewBulk<PayloadBulkAsprak>[]) => HasilAksi;
  pindahkanPraktikan: (input: {
    dariKelasId: string;
    keKelasId: string;
    praktikanUid: string;
  }) => HasilAksi;
  pindahkanAsprak: (input: {
    dariKelasId: string;
    keKelasId: string;
    asprakUid: string;
  }) => HasilAksi;
};

const AslabPreviewContext = createContext<AslabPreviewContextValue | null>(null);

export function AslabPreviewProvider({ children }: { children: ReactNode }) {
  const [ruangLabList, setRuangLabList] = useState<RuangLab[]>(RUANG_LAB_AWAL);
  const [kelasList, setKelasList] = useState<KelasAslab[]>(KELAS_AWAL);
  const [sesiList] = useState<SesiMonitoring[]>(SESI_AWAL);
  const [keuanganList] = useState<RiwayatKeuanganLab[]>(KEUANGAN_AWAL);

  const nilai = useMemo<AslabPreviewContextValue>(() => {
    function perbaruiRuangLab(
      labId: string,
      perubahan: Partial<RuangLab>,
    ): HasilAksi {
      setRuangLabList((daftar) =>
        daftar.map((item) =>
          item.id === labId ? { ...item, ...perubahan } : item,
        ),
      );
      return { ok: true, pesan: 'Konfigurasi ruang laboratorium diperbarui.' };
    }

    function tambahKelasTunggal(input: {
      mataKuliahId: string;
      namaKelas: string;
      labId: string;
    }): HasilAksi {
      const matkul = MATKUL_AWAL.find((m) => m.id === input.mataKuliahId);
      const lab = ruangLabList.find((l) => l.id === input.labId);
      if (!matkul) return { ok: false, pesan: 'Mata kuliah tidak ditemukan.' };
      if (!lab) return { ok: false, pesan: 'Lab fisik belum dipilih.' };

      const namaGabungan = buatNamaKelasMatkul(matkul.nama, input.namaKelas);
      if (!namaGabungan) {
        return { ok: false, pesan: 'Nama lab kelas wajib diisi.' };
      }

      if (
        kelasList.some(
          (k) => k.nama.toLowerCase() === namaGabungan.toLowerCase(),
        )
      ) {
        return { ok: false, pesan: `${namaGabungan} sudah terdaftar.` };
      }

      const kodeBersih = /^kelas\s+/i.test(input.namaKelas.trim())
        ? input.namaKelas.trim()
        : `Kelas ${input.namaKelas.trim()}`;

      setKelasList((daftar) => [
        ...daftar,
        {
          id: `kls-${Date.now()}`,
          kodeKelas: kodeBersih,
          nama: namaGabungan,
          mataKuliahId: matkul.id,
          mataKuliahNama: matkul.nama,
          labId: lab.id,
          labNama: lab.name,
          asprakList: [],
          pesertaList: [],
        },
      ]);

      return { ok: true, pesan: `${namaGabungan} berhasil ditambahkan.` };
    }

    function ubahKelas(
      kelasId: string,
      input: { namaKelas: string; labId: string },
    ): HasilAksi {
      const lab = ruangLabList.find((l) => l.id === input.labId);
      if (!lab) return { ok: false, pesan: 'Lab fisik tidak valid.' };

      const target = kelasList.find((k) => k.id === kelasId);
      if (!target) return { ok: false, pesan: 'Kelas tidak ditemukan.' };

      const namaGabungan = buatNamaKelasMatkul(
        target.mataKuliahNama,
        input.namaKelas,
      );
      if (!namaGabungan) {
        return { ok: false, pesan: 'Nama lab kelas wajib diisi.' };
      }

      const kodeBersih = /^kelas\s+/i.test(input.namaKelas.trim())
        ? input.namaKelas.trim()
        : `Kelas ${input.namaKelas.trim()}`;

      setKelasList((daftar) =>
        daftar.map((item) =>
          item.id === kelasId
            ? {
                ...item,
                kodeKelas: kodeBersih,
                nama: namaGabungan,
                labId: lab.id,
                labNama: lab.name,
              }
            : item,
        ),
      );

      return { ok: true, pesan: `${namaGabungan} berhasil diperbarui.` };
    }

    function simpanBulkKelas(
      baris: BarisReviewBulk<PayloadBulkKelas>[],
    ): HasilAksi {
      const diterima = baris.filter((b) => b.status === 'diterima');
      if (diterima.length === 0) {
        return { ok: false, pesan: 'Tidak ada baris yang diterima untuk disimpan.' };
      }

      const kelasBaru: KelasAslab[] = [];
      for (const item of diterima) {
        const matkul = MATKUL_AWAL.find(
          (m) =>
            m.nama.toLowerCase() === item.data.mataKuliah.trim().toLowerCase() ||
            m.kode.toLowerCase() === item.data.mataKuliah.trim().toLowerCase(),
        );
        const lab = ruangLabList.find(
          (l) =>
            l.code.toLowerCase() === item.data.kodeLab.trim().toLowerCase() ||
            l.name.toLowerCase() === item.data.kodeLab.trim().toLowerCase(),
        );
        if (!matkul || !lab) continue;

        const namaGabungan = buatNamaKelasMatkul(matkul.nama, item.data.namaKelas);
        if (
          !namaGabungan ||
          kelasList.some((k) => k.nama.toLowerCase() === namaGabungan.toLowerCase()) ||
          kelasBaru.some((k) => k.nama.toLowerCase() === namaGabungan.toLowerCase())
        ) {
          continue;
        }

        const kodeBersih = /^kelas\s+/i.test(item.data.namaKelas.trim())
          ? item.data.namaKelas.trim()
          : `Kelas ${item.data.namaKelas.trim()}`;

        kelasBaru.push({
          id: `kls-bulk-${Date.now()}-${item.nomorBaris}`,
          kodeKelas: kodeBersih,
          nama: namaGabungan,
          mataKuliahId: matkul.id,
          mataKuliahNama: matkul.nama,
          labId: lab.id,
          labNama: lab.name,
          asprakList: [],
          pesertaList: [],
        });
      }

      if (kelasBaru.length === 0) {
        return {
          ok: false,
          pesan: 'Semua baris yang diterima sudah ada atau belum valid.',
        };
      }

      setKelasList((daftar) => [...daftar, ...kelasBaru]);
      return {
        ok: true,
        pesan: `${kelasBaru.length} kelas baru berhasil disimpan dari review CSV.`,
      };
    }

    function tambahPraktikanTunggal(input: {
      kelasId: string;
      nim: string;
      nama: string;
    }): HasilAksi {
      const cekNim = validasiNim(input.nim);
      if (!cekNim.ok) return cekNim;

      const kelas = kelasList.find((k) => k.id === input.kelasId);
      if (!kelas) return { ok: false, pesan: 'Kelas tidak ditemukan.' };

      const nimBersih = input.nim.trim();
      if (kelas.pesertaList.some((p) => p.nomorInduk === nimBersih)) {
        return { ok: false, pesan: `NIM ${nimBersih} sudah terdaftar di kelas ini.` };
      }

      const namaTampil = input.nama.trim() || `Praktikan ${nimBersih.slice(-4)}`;
      const pesertaBaru: AnggotaKelas = {
        uid: `prk-${nimBersih}`,
        nama: namaTampil,
        nomorInduk: nimBersih,
        peran: 'praktikan',
      };

      setKelasList((daftar) =>
        daftar.map((item) =>
          item.id === input.kelasId
            ? { ...item, pesertaList: [...item.pesertaList, pesertaBaru] }
            : item,
        ),
      );

      return { ok: true, pesan: `${namaTampil} ditambahkan ke ${kelas.nama}.` };
    }

    function hapusPraktikan(kelasId: string, uid: string): HasilAksi {
      setKelasList((daftar) =>
        daftar.map((item) =>
          item.id === kelasId
            ? {
                ...item,
                pesertaList: item.pesertaList.filter((p) => p.uid !== uid),
              }
            : item,
        ),
      );
      return { ok: true, pesan: 'Praktikan dihapus dari kelas.' };
    }

    function simpanBulkPraktikan(
      baris: BarisReviewBulk<PayloadBulkPraktikan>[],
    ): HasilAksi {
      const diterima = baris.filter((b) => b.status === 'diterima');
      if (diterima.length === 0) {
        return { ok: false, pesan: 'Tidak ada baris yang diterima untuk disimpan.' };
      }

      let tersimpan = 0;
      setKelasList((daftar) =>
        daftar.map((kelas) => {
          const tambahan = diterima
            .filter(
              (b) =>
                b.data.namaKelas.trim().toLowerCase() ===
                  kelas.nama.toLowerCase() &&
                validasiNim(b.data.nim).ok &&
                !kelas.pesertaList.some(
                  (p) => p.nomorInduk === b.data.nim.trim(),
                ),
            )
            .map<AnggotaKelas>((b) => {
              tersimpan += 1;
              const nimBersih = b.data.nim.trim();
              return {
                uid: `prk-${nimBersih}`,
                nama:
                  b.data.namaPraktikan.trim() ||
                  `Praktikan ${nimBersih.slice(-4)}`,
                nomorInduk: nimBersih,
                peran: 'praktikan',
              };
            });

          if (tambahan.length === 0) return kelas;
          return { ...kelas, pesertaList: [...kelas.pesertaList, ...tambahan] };
        }),
      );

      return {
        ok: tersimpan > 0,
        pesan:
          tersimpan > 0
            ? `${tersimpan} praktikan berhasil dimasukkan ke kelas.`
            : 'Tidak ada praktikan baru yang dapat disimpan.',
      };
    }

    function tugaskanAsprak(input: {
      kelasId: string;
      nomorInduk: string;
      nama: string;
    }): HasilAksi {
      const kelas = kelasList.find((k) => k.id === input.kelasId);
      if (!kelas) return { ok: false, pesan: 'Kelas tidak ditemukan.' };
      if (!input.nomorInduk.trim()) {
        return { ok: false, pesan: 'Nomor induk Asprak wajib diisi.' };
      }
      if (kelas.asprakList.length >= MAKS_ASPRAK_PER_KELAS) {
        return {
          ok: false,
          pesan: `Maksimal ${MAKS_ASPRAK_PER_KELAS} Asprak aktif per kelas.`,
        };
      }

      const idBersih = input.nomorInduk.trim();
      if (
        kelas.asprakList.some(
          (a) => a.nomorInduk.toLowerCase() === idBersih.toLowerCase(),
        )
      ) {
        return { ok: false, pesan: 'Asprak ini sudah bertugas di kelas tersebut.' };
      }

      const master = ASPRAK_MASTER.find(
        (a) => a.nomorInduk.toLowerCase() === idBersih.toLowerCase(),
      );
      const asprakBaru: AnggotaKelas = master ?? {
        uid: `asp-${idBersih}`,
        nama: input.nama.trim() || `Asprak ${idBersih}`,
        nomorInduk: idBersih,
        peran: 'asprak',
      };

      setKelasList((daftar) =>
        daftar.map((item) =>
          item.id === input.kelasId
            ? { ...item, asprakList: [...item.asprakList, asprakBaru] }
            : item,
        ),
      );

      return {
        ok: true,
        pesan: `${asprakBaru.nama} ditugaskan ke ${kelas.nama}.`,
      };
    }

    function cabutAsprak(kelasId: string, uid: string): HasilAksi {
      setKelasList((daftar) =>
        daftar.map((item) =>
          item.id === kelasId
            ? {
                ...item,
                asprakList: item.asprakList.filter((a) => a.uid !== uid),
              }
            : item,
        ),
      );
      return { ok: true, pesan: 'Penugasan Asprak dinonaktifkan dari kelas.' };
    }

    function simpanBulkAsprak(
      baris: BarisReviewBulk<PayloadBulkAsprak>[],
    ): HasilAksi {
      const diterima = baris.filter((b) => b.status === 'diterima');
      if (diterima.length === 0) {
        return { ok: false, pesan: 'Tidak ada baris yang diterima untuk disimpan.' };
      }

      let tersimpan = 0;
      setKelasList((daftar) =>
        daftar.map((kelas) => {
          const slotSisa = MAKS_ASPRAK_PER_KELAS - kelas.asprakList.length;
          if (slotSisa <= 0) return kelas;

          const kandidat = diterima
            .filter(
              (b) =>
                b.data.namaKelas.trim().toLowerCase() ===
                  kelas.nama.toLowerCase() &&
                b.data.nomorInduk.trim().length > 0 &&
                !kelas.asprakList.some(
                  (a) =>
                    a.nomorInduk.toLowerCase() ===
                    b.data.nomorInduk.trim().toLowerCase(),
                ),
            )
            .slice(0, slotSisa)
            .map<AnggotaKelas>((b) => {
              tersimpan += 1;
              const idBersih = b.data.nomorInduk.trim();
              const master = ASPRAK_MASTER.find(
                (a) => a.nomorInduk.toLowerCase() === idBersih.toLowerCase(),
              );
              return (
                master ?? {
                  uid: `asp-${idBersih}`,
                  nama: b.data.namaAsprak.trim() || `Asprak ${idBersih}`,
                  nomorInduk: idBersih,
                  peran: 'asprak',
                }
              );
            });

          if (kandidat.length === 0) return kelas;
          return { ...kelas, asprakList: [...kelas.asprakList, ...kandidat] };
        }),
      );

      return {
        ok: tersimpan > 0,
        pesan:
          tersimpan > 0
            ? `${tersimpan} penugasan Asprak berhasil disimpan.`
            : 'Tidak ada penugasan Asprak baru yang memenuhi kuota 2 Asprak.',
      };
    }

    function pindahkanPraktikan(input: {
      dariKelasId: string;
      keKelasId: string;
      praktikanUid: string;
    }): HasilAksi {
      if (input.dariKelasId === input.keKelasId) {
        return { ok: false, pesan: 'Kelas asal dan tujuan tidak boleh sama.' };
      }

      const asal = kelasList.find((k) => k.id === input.dariKelasId);
      const tujuan = kelasList.find((k) => k.id === input.keKelasId);
      if (!asal || !tujuan) {
        return { ok: false, pesan: 'Kelas asal atau tujuan tidak ditemukan.' };
      }

      if (asal.mataKuliahId !== tujuan.mataKuliahId) {
        return {
          ok: false,
          pesan: 'Perpindahan hanya diizinkan pada mata kuliah yang sama.',
        };
      }

      const anggota = asal.pesertaList.find((p) => p.uid === input.praktikanUid);
      if (!anggota) {
        return { ok: false, pesan: 'Praktikan tidak ditemukan di kelas asal.' };
      }

      if (tujuan.pesertaList.some((p) => p.nomorInduk === anggota.nomorInduk)) {
        return {
          ok: false,
          pesan: 'Praktikan sudah terdaftar di kelas tujuan.',
        };
      }

      setKelasList((daftar) =>
        daftar.map((item) => {
          if (item.id === asal.id) {
            return {
              ...item,
              pesertaList: item.pesertaList.filter(
                (p) => p.uid !== anggota.uid,
              ),
            };
          }
          if (item.id === tujuan.id) {
            return {
              ...item,
              pesertaList: [...item.pesertaList, anggota],
            };
          }
          return item;
        }),
      );

      return {
        ok: true,
        pesan: `${anggota.nama} dipindahkan ke ${tujuan.nama}. Riwayat sesi lama tetap aman.`,
      };
    }

    function pindahkanAsprak(input: {
      dariKelasId: string;
      keKelasId: string;
      asprakUid: string;
    }): HasilAksi {
      if (input.dariKelasId === input.keKelasId) {
        return { ok: false, pesan: 'Kelas asal dan tujuan tidak boleh sama.' };
      }

      const asal = kelasList.find((k) => k.id === input.dariKelasId);
      const tujuan = kelasList.find((k) => k.id === input.keKelasId);
      if (!asal || !tujuan) {
        return { ok: false, pesan: 'Kelas asal atau tujuan tidak ditemukan.' };
      }

      if (asal.mataKuliahId !== tujuan.mataKuliahId) {
        return {
          ok: false,
          pesan: 'Perpindahan Asprak harus pada mata kuliah yang sama.',
        };
      }

      if (tujuan.asprakList.length >= MAKS_ASPRAK_PER_KELAS) {
        return {
          ok: false,
          pesan: `Kelas tujuan sudah memiliki ${MAKS_ASPRAK_PER_KELAS} Asprak aktif.`,
        };
      }

      const asprak = asal.asprakList.find((a) => a.uid === input.asprakUid);
      if (!asprak) {
        return { ok: false, pesan: 'Asprak tidak ditemukan di kelas asal.' };
      }

      if (tujuan.asprakList.some((a) => a.uid === asprak.uid)) {
        return { ok: false, pesan: 'Asprak sudah bertugas di kelas tujuan.' };
      }

      setKelasList((daftar) =>
        daftar.map((item) => {
          if (item.id === asal.id) {
            return {
              ...item,
              asprakList: item.asprakList.filter((a) => a.uid !== asprak.uid),
            };
          }
          if (item.id === tujuan.id) {
            return {
              ...item,
              asprakList: [...item.asprakList, asprak],
            };
          }
          return item;
        }),
      );

      return {
        ok: true,
        pesan: `${asprak.nama} dipindahkan dari ${asal.kodeKelas} ke ${tujuan.kodeKelas}.`,
      };
    }

    return {
      matkulList: MATKUL_AWAL,
      ruangLabList,
      kelasList,
      asprakMaster: ASPRAK_MASTER,
      sesiList,
      keuanganList,
      perbaruiRuangLab,
      tambahKelasTunggal,
      ubahKelas,
      simpanBulkKelas,
      tambahPraktikanTunggal,
      hapusPraktikan,
      simpanBulkPraktikan,
      tugaskanAsprak,
      cabutAsprak,
      simpanBulkAsprak,
      pindahkanPraktikan,
      pindahkanAsprak,
    };
  }, [ruangLabList, kelasList, sesiList, keuanganList]);

  return (
    <AslabPreviewContext.Provider value={nilai}>
      {children}
    </AslabPreviewContext.Provider>
  );
}

export function useAslabPreview(): AslabPreviewContextValue {
  const konteks = useContext(AslabPreviewContext);
  if (!konteks) {
    throw new Error(
      'useAslabPreview harus dipanggil di dalam AslabPreviewProvider',
    );
  }
  return konteks;
}
