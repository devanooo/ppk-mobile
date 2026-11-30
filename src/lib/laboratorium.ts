import {
  buatNamaKelasMatkul,
  parseCsv,
  validasiBatasKeterlambatan,
  validasiJamSesi,
  validasiKoordinat,
  validasiNim,
  validasiRadius,
  type HasilValidasi,
} from './validasi';

export type CakupanLokasiPresensi = 'dalam-radius' | 'bebas-lokasi';

export type RentangFilterWaktu = 'hari' | 'minggu' | 'bulan';

export type RuangLab = {
  id: string;
  code: string;
  name: string;
  building: string;
  floor: number;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  cakupanLokasi: CakupanLokasiPresensi;
  batasKeterlambatanMenit: number;
  jamMinimalBukaSesi: string;
  jamMaksimalBukaSesi: string;
  isActive: boolean;
};

export type MataKuliahMaster = {
  id: string;
  kode: string;
  nama: string;
};

export type AnggotaKelas = {
  uid: string;
  nama: string;
  nomorInduk: string;
  peran: 'praktikan' | 'asprak';
};

export type KelasAslab = {
  id: string;
  kodeKelas: string;
  nama: string;
  mataKuliahId: string;
  mataKuliahNama: string;
  labId: string;
  labNama: string;
  asprakList: AnggotaKelas[];
  pesertaList: AnggotaKelas[];
};

export type SesiMonitoring = {
  id: string;
  kelasId: string;
  kelasNama: string;
  labId: string;
  labNama: string;
  tanggal: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  status: 'belum-dibuka' | 'dibuka' | 'ditutup';
  asprakNama: string;
  jumlahHadir: number;
  jumlahPeserta: number;
  rentang: RentangFilterWaktu[];
};

export type StatusKeuanganLab = 'belum-dibayar' | 'pending' | 'dibayar' | 'gagal';

export type RiwayatKeuanganLab = {
  id: string;
  tagihanId: string;
  praktikanNama: string;
  praktikanNim: string;
  kelasNama: string;
  labId: string;
  labNama: string;
  tanggal: string;
  nominal: number;
  status: StatusKeuanganLab;
  rentang: RentangFilterWaktu[];
};

export type JenisBulkInsert = 'kelas' | 'praktikan' | 'asprak';

export type BarisReviewBulk<T extends Record<string, string>> = {
  id: string;
  nomorBaris: number;
  data: T;
  status: 'diterima' | 'ditolak';
  galat: string[];
};

export type PayloadBulkKelas = {
  mataKuliah: string;
  namaKelas: string;
  kodeLab: string;
};

export type PayloadBulkPraktikan = {
  nim: string;
  namaKelas: string;
  namaPraktikan: string;
};

export type PayloadBulkAsprak = {
  nomorInduk: string;
  namaKelas: string;
  namaAsprak: string;
};

export const MAKS_ASPRAK_PER_KELAS = 2;

export const TEMPLATE_CSV: Record<
  JenisBulkInsert,
  { namaFile: string; judul: string; isi: string; contohBermasalah: string }
> = {
  kelas: {
    namaFile: 'template-bulk-kelas-matkul.csv',
    judul: 'Template Lab per Matkul (Kelas)',
    isi: [
      'mata_kuliah,nama_kelas,kode_lab',
      'Dasar Pemrograman,Kelas C,LAB_AP',
      'Dasar Pemrograman,Kelas D,LAB_B',
    ].join('\n'),
    contohBermasalah: [
      'mata_kuliah,nama_kelas,kode_lab',
      'Dasar Pemrograman,Kelas C,LAB_AP',
      'Dasar Pemrograman,,LAB_C',
      'Basis Data,Kelas A,LAB_Z',
    ].join('\n'),
  },
  praktikan: {
    namaFile: 'template-bulk-praktikan-kelas.csv',
    judul: 'Template Praktikan ke Lab (Kelas)',
    isi: [
      'nim,nama_kelas,nama_praktikan',
      '24060123120001,Dasar Pemrograman - Kelas A,Raka Pratama',
      '24060123120002,Dasar Pemrograman - Kelas B,Sinta Dewi',
    ].join('\n'),
    contohBermasalah: [
      'nim,nama_kelas,nama_praktikan',
      '24060123120005,Dasar Pemrograman - Kelas A,Nadia Putri',
      '24060123120,Dasar Pemrograman - Kelas A,NIM Kurang Digit',
      '24060123120006,,Kelas Belum Diisi',
    ].join('\n'),
  },
  asprak: {
    namaFile: 'template-bulk-asprak-kelas.csv',
    judul: 'Template Penugasan Asprak',
    isi: [
      'nomor_induk,nama_kelas,nama_asprak',
      'ASP-003,Dasar Pemrograman - Kelas B,Bima Sakti',
      'ASP-004,Dasar Pemrograman - Kelas B,Larasati',
    ].join('\n'),
    contohBermasalah: [
      'nomor_induk,nama_kelas,nama_asprak',
      'ASP-003,Dasar Pemrograman - Kelas B,Bima Sakti',
      'ASP-004,Dasar Pemrograman - Kelas A,Slot Penuh Contoh',
      ',Dasar Pemrograman - Kelas B,Nomor Induk Kosong',
    ].join('\n'),
  },
};

export function validasiKonfigurasiRuangLab(input: {
  name: string;
  building: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  batasKeterlambatanMenit: number;
  jamMinimalBukaSesi: string;
  jamMaksimalBukaSesi: string;
}): HasilValidasi {
  if (!input.name.trim()) {
    return { ok: false, pesan: 'Nama ruang laboratorium wajib diisi' };
  }

  if (!input.building.trim()) {
    return { ok: false, pesan: 'Nama gedung wajib diisi' };
  }

  const cekKoordinat = validasiKoordinat(input.latitude, input.longitude);
  if (!cekKoordinat.ok) return cekKoordinat;

  const cekRadius = validasiRadius(input.radiusMeters);
  if (!cekRadius.ok) return cekRadius;

  const cekTelat = validasiBatasKeterlambatan(input.batasKeterlambatanMenit);
  if (!cekTelat.ok) return cekTelat;

  const cekJam = validasiJamSesi(
    input.jamMinimalBukaSesi,
    input.jamMaksimalBukaSesi,
  );
  if (!cekJam.ok) return cekJam;

  return { ok: true };
}

export function validasiBarisBulkKelas(
  data: PayloadBulkKelas,
  matkulTersedia: MataKuliahMaster[],
  labTersedia: RuangLab[],
): string[] {
  const galat: string[] = [];

  if (!data.mataKuliah.trim()) {
    galat.push('Mata kuliah masih kosong');
  } else {
    const cocokMatkul = matkulTersedia.some(
      (item) =>
        item.nama.toLowerCase() === data.mataKuliah.trim().toLowerCase() ||
        item.kode.toLowerCase() === data.mataKuliah.trim().toLowerCase(),
    );
    if (!cocokMatkul) {
      galat.push(`Mata kuliah "${data.mataKuliah}" tidak berada di cakupan Aslab`);
    }
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama lab kelas (mis. A / Kelas A) masih kosong');
  }

  if (!data.kodeLab.trim()) {
    galat.push('Kode lab fisik masih kosong');
  } else {
    const cocokLab = labTersedia.some(
      (lab) =>
        lab.code.toLowerCase() === data.kodeLab.trim().toLowerCase() ||
        lab.name.toLowerCase() === data.kodeLab.trim().toLowerCase(),
    );
    if (!cocokLab) {
      galat.push(`Lab fisik "${data.kodeLab}" tidak ditemukan`);
    }
  }

  return galat;
}

export function validasiBarisBulkPraktikan(
  data: PayloadBulkPraktikan,
  kelasTersedia: KelasAslab[],
): string[] {
  const galat: string[] = [];

  const cekNim = validasiNim(data.nim);
  if (!cekNim.ok) {
    galat.push(cekNim.pesan);
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama kelas tujuan masih kosong');
  } else {
    const kelas = kelasTersedia.find(
      (item) => item.nama.toLowerCase() === data.namaKelas.trim().toLowerCase(),
    );
    if (!kelas) {
      galat.push(`Kelas "${data.namaKelas}" tidak ditemukan`);
    } else if (
      cekNim.ok &&
      kelas.pesertaList.some((p) => p.nomorInduk === data.nim.trim())
    ) {
      galat.push(`NIM ${data.nim.trim()} sudah terdaftar di kelas ini`);
    }
  }

  return galat;
}

export function validasiBarisBulkAsprak(
  data: PayloadBulkAsprak,
  kelasTersedia: KelasAslab[],
): string[] {
  const galat: string[] = [];

  if (!data.nomorInduk.trim()) {
    galat.push('Nomor induk Asprak masih kosong');
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama kelas tujuan masih kosong');
  } else {
    const kelas = kelasTersedia.find(
      (item) => item.nama.toLowerCase() === data.namaKelas.trim().toLowerCase(),
    );
    if (!kelas) {
      galat.push(`Kelas "${data.namaKelas}" tidak ditemukan`);
    } else {
      if (kelas.asprakList.length >= MAKS_ASPRAK_PER_KELAS) {
        galat.push(`Kelas sudah memiliki ${MAKS_ASPRAK_PER_KELAS} Asprak aktif`);
      }
      if (
        data.nomorInduk.trim() &&
        kelas.asprakList.some(
          (a) =>
            a.nomorInduk.toLowerCase() === data.nomorInduk.trim().toLowerCase(),
        )
      ) {
        galat.push(`Asprak ${data.nomorInduk.trim()} sudah bertugas di kelas ini`);
      }
    }
  }

  return galat;
}

function lewatiHeaderCsv(baris: string[][], kataKunciHeader: string[]): string[][] {
  if (baris.length === 0) return [];
  const pertama = baris[0].map((sel) => sel.toLowerCase());
  const adalahHeader = kataKunciHeader.some((kunci) =>
    pertama.some((sel) => sel.includes(kunci)),
  );
  return adalahHeader ? baris.slice(1) : baris;
}

export function parseCsvBulkKelas(
  teks: string,
  matkulTersedia: MataKuliahMaster[],
  labTersedia: RuangLab[],
): BarisReviewBulk<PayloadBulkKelas>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), ['mata_kuliah', 'matkul']);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkKelas = {
      mataKuliah: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
      kodeLab: kolom[2] ?? '',
    };
    const galat = validasiBarisBulkKelas(data, matkulTersedia, labTersedia);
    return {
      id: `bulk-kelas-${indeks + 1}`,
      nomorBaris: indeks + 1,
      data,
      status: galat.length === 0 ? 'diterima' : 'ditolak',
      galat,
    };
  });
}

export function parseCsvBulkPraktikan(
  teks: string,
  kelasTersedia: KelasAslab[],
): BarisReviewBulk<PayloadBulkPraktikan>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), ['nim', 'nama_kelas']);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkPraktikan = {
      nim: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
      namaPraktikan: kolom[2] ?? '',
    };
    const galat = validasiBarisBulkPraktikan(data, kelasTersedia);
    return {
      id: `bulk-praktikan-${indeks + 1}`,
      nomorBaris: indeks + 1,
      data,
      status: galat.length === 0 ? 'diterima' : 'ditolak',
      galat,
    };
  });
}

export function parseCsvBulkAsprak(
  teks: string,
  kelasTersedia: KelasAslab[],
): BarisReviewBulk<PayloadBulkAsprak>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), ['nomor_induk', 'nama_kelas']);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkAsprak = {
      nomorInduk: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
      namaAsprak: kolom[2] ?? '',
    };
    const galat = validasiBarisBulkAsprak(data, kelasTersedia);
    return {
      id: `bulk-asprak-${indeks + 1}`,
      nomorBaris: indeks + 1,
      data,
      status: galat.length === 0 ? 'diterima' : 'ditolak',
      galat,
    };
  });
}

export function hitungPraktikanUnik(kelasList: KelasAslab[]): number {
  const unik = new Set<string>();
  for (const kelas of kelasList) {
    for (const peserta of kelas.pesertaList) {
      unik.add(peserta.nomorInduk || peserta.uid);
    }
  }
  return unik.size;
}

export function formatRupiah(nominal: number): string {
  return `Rp${nominal.toLocaleString('id-ID')}`;
}

export { buatNamaKelasMatkul };
