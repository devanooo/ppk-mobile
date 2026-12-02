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
    return {
      ok: false,
      pesan: 'Latitude harus berupa angka antara -90 sampai 90.',
    };
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return {
      ok: false,
      pesan: 'Longitude harus berupa angka antara -180 sampai 180.',
    };
  }

  return { ok: true };
}

export function validasiBilanganBulatRentang(
  nilai: number,
  min: number,
  max: number,
  label: string,
): HasilValidasi {
  if (!Number.isInteger(nilai) || nilai < min || nilai > max) {
    return {
      ok: false,
      pesan: `${label} harus berupa bilangan bulat antara ${min} sampai ${max}.`,
    };
  }

  return { ok: true };
}

const POLA_JAM_HH_MM = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const ZONA_WAKTU_OPERASIONAL_SESI = 'Asia/Jakarta';
export const OFFSET_WIB_MENIT = 7 * 60;
export const JAM_MINIMAL_OPERASIONAL_SESI = '07:00';
export const JAM_MAKSIMAL_OPERASIONAL_SESI = '21:00';

const MENIT_MINIMAL_OPERASIONAL = 7 * 60;
const MENIT_MAKSIMAL_OPERASIONAL = 21 * 60;

export type WaktuJakarta = {
  tahun: number;
  bulan: number;
  hari: number;
  jam: number;
  menit: number;
  detik: number;
  totalMenit: number;
  teksJam: string;
};

/** Mengubah teks jam `HH:mm` menjadi jumlah menit sejak 00:00. */
export function konversiMenitJam(jam: string): number | null {
  const cocok = POLA_JAM_HH_MM.exec(jam.trim());
  if (!cocok) return null;

  return Number(cocok[1]) * 60 + Number(cocok[2]);
}

/** Mengambil komponen tanggal dan waktu pada zona `Asia/Jakarta` (WIB, UTC+7). */
export function waktuJakarta(tanggal: Date = new Date()): WaktuJakarta {
  const wib = new Date(tanggal.getTime() + OFFSET_WIB_MENIT * 60_000);
  const jam = wib.getUTCHours();
  const menit = wib.getUTCMinutes();

  return {
    tahun: wib.getUTCFullYear(),
    bulan: wib.getUTCMonth() + 1,
    hari: wib.getUTCDate(),
    jam,
    menit,
    detik: wib.getUTCSeconds(),
    totalMenit: jam * 60 + menit,
    teksJam: `${String(jam).padStart(2, '0')}.${String(menit).padStart(2, '0')}`,
  };
}

/** Mengubah pasangan `YYYY-MM-DD` dan `HH:mm` menjadi Date pada zona `Asia/Jakarta`. */
export function keTanggalWaktuJakarta(tanggal: string, jam: string): Date | null {
  const cocokTanggal = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal.trim());
  const cocokJam = POLA_JAM_HH_MM.exec(jam.trim());

  if (!cocokTanggal || !cocokJam) return null;

  const tahun = Number(cocokTanggal[1]);
  const bulan = Number(cocokTanggal[2]);
  const hari = Number(cocokTanggal[3]);
  const pukul = Number(cocokJam[1]);
  const menit = Number(cocokJam[2]);

  const tanggalValid = new Date(Date.UTC(tahun, bulan - 1, hari));
  if (
    tanggalValid.getUTCFullYear() !== tahun ||
    tanggalValid.getUTCMonth() !== bulan - 1 ||
    tanggalValid.getUTCDate() !== hari
  ) {
    return null;
  }

  const hasil = new Date(
    Date.UTC(tahun, bulan - 1, hari, pukul, menit, 0, 0) -
      OFFSET_WIB_MENIT * 60_000,
  );

  return Number.isNaN(hasil.getTime()) ? null : hasil;
}

/** Memvalidasi bahwa waktu saat ini di `Asia/Jakarta` berada dalam 07.00-21.00 WIB. */
export function validasiJamOperasionalBukaSesi(
  sekarang: Date = new Date(),
): { ok: boolean; pesan: string } {
  if (Number.isNaN(sekarang.getTime())) {
    return { ok: false, pesan: 'Waktu sistem tidak valid.' };
  }

  const wib = waktuJakarta(sekarang);

  if (wib.totalMenit < MENIT_MINIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: `Pembukaan sesi belum tersedia. Sesi hanya dapat dibuka pukul 07.00 sampai 21.00 WIB (saat ini pukul ${wib.teksJam} WIB).`,
    };
  }

  if (wib.totalMenit > MENIT_MAKSIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: `Batas waktu pembukaan sesi telah berakhir. Sesi hanya dapat dibuka pukul 07.00 sampai 21.00 WIB (saat ini pukul ${wib.teksJam} WIB).`,
    };
  }

  return { ok: true, pesan: 'Berada dalam jam operasional pembukaan sesi' };
}

/** Memvalidasi jam mulai dan selesai jadwal sesi berada dalam 07.00-21.00 WIB. */
export function validasiRentangJamOperasionalSesi(
  jamMulai: string,
  jamSelesai: string,
): { ok: boolean; pesan: string } {
  const menitMulai = konversiMenitJam(jamMulai);
  const menitSelesai = konversiMenitJam(jamSelesai);

  if (menitMulai === null || menitSelesai === null) {
    return { ok: false, pesan: 'Format jam tidak valid' };
  }

  if (menitMulai < MENIT_MINIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: 'Jam mulai sesi tidak boleh sebelum pukul 07.00 WIB.',
    };
  }

  if (menitMulai > MENIT_MAKSIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: 'Jam mulai sesi tidak boleh melewati pukul 21.00 WIB.',
    };
  }

  if (menitSelesai < MENIT_MINIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: 'Jam selesai sesi tidak boleh sebelum pukul 07.00 WIB.',
    };
  }

  if (menitSelesai > MENIT_MAKSIMAL_OPERASIONAL) {
    return {
      ok: false,
      pesan: 'Jam selesai sesi tidak boleh melewati pukul 21.00 WIB.',
    };
  }

  if (menitMulai >= menitSelesai) {
    return {
      ok: false,
      pesan: 'Jam selesai harus setelah jam mulai',
    };
  }

  return { ok: true, pesan: 'Data sesi valid' };
}

export function validasiJamSesi(
  jamMinimal: string,
  jamMaksimal: string,
): HasilValidasi {
  const min = jamMinimal.trim();
  const max = jamMaksimal.trim();

  if (!POLA_JAM_HH_MM.test(min)) {
    return {
      ok: false,
      pesan: 'Jam minimal buka sesi harus berformat HH:mm (contoh: 07:00).',
    };
  }

  if (!POLA_JAM_HH_MM.test(max)) {
    return {
      ok: false,
      pesan: 'Jam maksimal buka sesi harus berformat HH:mm (contoh: 21:00).',
    };
  }

  if (min >= max) {
    return {
      ok: false,
      pesan: 'Jam minimal buka sesi harus lebih awal dari jam maksimal.',
    };
  }

  return { ok: true };
}

/**
 * Membentuk nama kelas praktikum yang konsisten: "{Nama Matkul} - Kelas {Kode}"
 * tanpa menduplikasi kata "Kelas" bila sudah diawali "Kelas ".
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
 * Mengambil bagian nama/kode kelas dari nama kelas gabungan untuk form edit.
 */
export function ekstrakKodeKelas(
  namaLengkap: string,
  namaMatkul: string,
): string {
  const penuh = namaLengkap.trim();
  const matkul = namaMatkul.trim();

  if (!penuh) return '';
  if (!matkul) return penuh;

  const awalan = `${matkul} - `;
  if (penuh.toLowerCase().startsWith(awalan.toLowerCase())) {
    return penuh.slice(awalan.length).trim();
  }

  return penuh;
}

// =========================================================
// PARSER CSV & VALIDASI BULK INSERT (TAHAP 3)
// =========================================================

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
};

export type PayloadBulkAsprak = {
  nomorInduk: string;
  namaKelas: string;
};

export type InfoMatkulValidasi = {
  id: string;
  kode: string | null;
  nama: string;
};

export type InfoLabValidasi = {
  id: string;
  code: string;
  name: string;
};

export type InfoKelasValidasi = {
  id: string;
  nama: string;
};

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
      'Dasar Pemrograman,,LAB_B',
      'Basis Data,Kelas A,LAB_Z',
    ].join('\n'),
  },
  praktikan: {
    namaFile: 'template-bulk-praktikan-kelas.csv',
    judul: 'Template Praktikan ke Lab (Kelas)',
    isi: [
      'nim,nama_kelas',
      '24060123120001,Dasar Pemrograman - Kelas A',
      '24060123120002,Dasar Pemrograman - Kelas B',
    ].join('\n'),
    contohBermasalah: [
      'nim,nama_kelas',
      '24060123120001,Dasar Pemrograman - Kelas A',
      '2406012312,Dasar Pemrograman - Kelas A',
      '24060123120009,Kelas Tidak Ada',
    ].join('\n'),
  },
  asprak: {
    namaFile: 'template-bulk-asprak-kelas.csv',
    judul: 'Template Asprak ke Lab (Kelas)',
    isi: [
      'nomor_induk,nama_kelas',
      '24060121120001,Dasar Pemrograman - Kelas A',
      '24060121120002,Dasar Pemrograman - Kelas A',
    ].join('\n'),
    contohBermasalah: [
      'nomor_induk,nama_kelas',
      '24060121120001,Dasar Pemrograman - Kelas A',
      ',Dasar Pemrograman - Kelas A',
      '24060121120099,Kelas Tidak Ada',
    ].join('\n'),
  },
};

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
      if (barisSaatIni.some((sel) => sel !== '')) {
        barisHasil.push(barisSaatIni);
      }
      barisSaatIni = [];
      selSaatIni = '';
      continue;
    }

    selSaatIni += karakter;
  }

  barisSaatIni.push(selSaatIni.trim());
  if (barisSaatIni.some((sel) => sel !== '')) {
    barisHasil.push(barisSaatIni);
  }

  return barisHasil;
}

export function lewatiHeaderCsv(
  baris: string[][],
  kataKunciHeader: string[],
): string[][] {
  if (baris.length === 0) return [];
  const kolomPertama = (baris[0]?.[0] ?? '').toLowerCase();
  const adalahHeader = kataKunciHeader.some((kunci) =>
    kolomPertama.includes(kunci),
  );
  return adalahHeader ? baris.slice(1) : baris;
}

export function validasiBarisBulkKelas(
  data: PayloadBulkKelas,
  matkulTersedia: InfoMatkulValidasi[],
  labTersedia: InfoLabValidasi[],
  kelasTersedia: InfoKelasValidasi[] = [],
): string[] {
  const galat: string[] = [];
  const inputMatkul = data.mataKuliah.trim().toLowerCase();

  let matkulCocok: InfoMatkulValidasi | undefined;
  if (!inputMatkul) {
    galat.push('Mata kuliah masih kosong');
  } else {
    matkulCocok = matkulTersedia.find(
      (item) =>
        item.nama.trim().toLowerCase() === inputMatkul ||
        (item.kode ?? '').trim().toLowerCase() === inputMatkul,
    );
    if (!matkulCocok) {
      galat.push(
        `Mata kuliah "${data.mataKuliah}" tidak berada di cakupan Aslab`,
      );
    }
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama lab kelas (mis. A / Kelas A) masih kosong');
  } else if (matkulCocok) {
    const namaGabungan = buatNamaKelasMatkul(matkulCocok.nama, data.namaKelas);
    const sudahAda = kelasTersedia.some(
      (k) => k.nama.trim().toLowerCase() === namaGabungan.toLowerCase(),
    );
    if (sudahAda) {
      galat.push(`Kelas "${namaGabungan}" sudah terdaftar`);
    }
  }

  if (!data.kodeLab.trim()) {
    galat.push('Kode lab fisik masih kosong');
  } else {
    const targetLab = data.kodeLab.trim().toLowerCase();
    const cocokLab = labTersedia.some(
      (item) =>
        item.code.trim().toLowerCase() === targetLab ||
        item.id.trim().toLowerCase() === targetLab,
    );
    if (!cocokLab) {
      galat.push(`Kode lab "${data.kodeLab}" tidak ditemukan`);
    }
  }

  return galat;
}

export function validasiBarisBulkPraktikan(
  data: PayloadBulkPraktikan,
  kelasTersedia: InfoKelasValidasi[],
): string[] {
  const galat: string[] = [];

  const cekNim = validasiNim(data.nim);
  if (!cekNim.ok) {
    galat.push(cekNim.pesan);
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama kelas tujuan masih kosong');
  } else {
    const cocok = kelasTersedia.some(
      (item) =>
        item.nama.trim().toLowerCase() === data.namaKelas.trim().toLowerCase(),
    );
    if (!cocok) {
      galat.push(`Kelas "${data.namaKelas}" tidak ditemukan`);
    }
  }

  return galat;
}

export function validasiBarisBulkAsprak(
  data: PayloadBulkAsprak,
  kelasTersedia: InfoKelasValidasi[],
): string[] {
  const galat: string[] = [];

  if (!data.nomorInduk.trim()) {
    galat.push('Nomor induk Asprak masih kosong');
  } else {
    const cekNim = validasiNim(data.nomorInduk);
    if (!cekNim.ok) {
      galat.push(`Nomor induk Asprak harus ${PANJANG_NIM} digit angka`);
    }
  }

  if (!data.namaKelas.trim()) {
    galat.push('Nama kelas tujuan masih kosong');
  } else {
    const cocok = kelasTersedia.some(
      (item) =>
        item.nama.trim().toLowerCase() === data.namaKelas.trim().toLowerCase(),
    );
    if (!cocok) {
      galat.push(`Kelas "${data.namaKelas}" tidak ditemukan`);
    }
  }

  return galat;
}

export function parseCsvBulkKelas(
  teks: string,
  matkulTersedia: InfoMatkulValidasi[],
  labTersedia: InfoLabValidasi[],
  kelasTersedia: InfoKelasValidasi[] = [],
): BarisReviewBulk<PayloadBulkKelas>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), ['mata_kuliah', 'matkul']);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkKelas = {
      mataKuliah: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
      kodeLab: kolom[2] ?? '',
    };
    const galat = validasiBarisBulkKelas(
      data,
      matkulTersedia,
      labTersedia,
      kelasTersedia,
    );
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
  kelasTersedia: InfoKelasValidasi[],
): BarisReviewBulk<PayloadBulkPraktikan>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), ['nim', 'nama_kelas']);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkPraktikan = {
      nim: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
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
  kelasTersedia: InfoKelasValidasi[],
): BarisReviewBulk<PayloadBulkAsprak>[] {
  const barisData = lewatiHeaderCsv(parseCsv(teks), [
    'nomor_induk',
    'nama_kelas',
  ]);

  return barisData.map((kolom, indeks) => {
    const data: PayloadBulkAsprak = {
      nomorInduk: kolom[0] ?? '',
      namaKelas: kolom[1] ?? '',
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

// =========================================================
// FILTER WAKTU & AGREGASI MONITORING ASLAB (TAHAP 7)
// =========================================================

export type RentangFilterWaktu = 'hari' | 'minggu' | 'bulan';

export const OPSI_RENTANG_WAKTU: { id: RentangFilterWaktu; label: string }[] = [
  { id: 'hari', label: 'Harian' },
  { id: 'minggu', label: 'Mingguan' },
  { id: 'bulan', label: 'Bulanan' },
];

const NAMA_HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const NAMA_BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];
const NAMA_BULAN_PENUH = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** Memeriksa apakah dua tanggal berada pada hari kalender yang sama. */
export function adalahHariSama(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Menggeser tanggal patokan mundur (-1) atau maju (+1) sesuai rentang aktif. */
export function geserTanggalPatokan(
  patokan: Date,
  rentang: RentangFilterWaktu,
  arah: -1 | 1,
): Date {
  const tahun = patokan.getFullYear();
  const bulan = patokan.getMonth();
  const hari = patokan.getDate();

  if (rentang === 'hari') {
    return new Date(tahun, bulan, hari + arah);
  }

  if (rentang === 'minggu') {
    return new Date(tahun, bulan, hari + arah * 7);
  }

  const bulanTarget = bulan + arah;
  const hariMaks = new Date(tahun, bulanTarget + 1, 0).getDate();
  return new Date(tahun, bulanTarget, Math.min(hari, hariMaks));
}

/** Memformat label rentang tanggal patokan untuk UI Dashboard & Monitoring. */
export function formatLabelRentangPatokan(
  patokan: Date,
  rentang: RentangFilterWaktu,
): string {
  const tahun = patokan.getFullYear();
  const bulan = patokan.getMonth();
  const hari = patokan.getDate();

  if (rentang === 'hari') {
    const namaHari = NAMA_HARI_SINGKAT[patokan.getDay()];
    return `${namaHari}, ${hari} ${NAMA_BULAN_SINGKAT[bulan]} ${tahun}`;
  }

  if (rentang === 'minggu') {
    const awal = new Date(tahun, bulan, hari);
    const akhir = new Date(tahun, bulan, hari + 6);
    const samaBulan =
      awal.getMonth() === akhir.getMonth() &&
      awal.getFullYear() === akhir.getFullYear();
    if (samaBulan) {
      return `${awal.getDate()} - ${akhir.getDate()} ${NAMA_BULAN_SINGKAT[akhir.getMonth()]} ${akhir.getFullYear()}`;
    }
    return `${awal.getDate()} ${NAMA_BULAN_SINGKAT[awal.getMonth()]} - ${akhir.getDate()} ${NAMA_BULAN_SINGKAT[akhir.getMonth()]} ${akhir.getFullYear()}`;
  }

  return `${NAMA_BULAN_PENUH[bulan]} ${tahun}`;
}

function parseTanggalIsoLokal(tanggalIso: string): Date | null {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggalIso.trim());
  if (!cocok) return null;

  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  const tanggal = new Date(tahun, bulan - 1, hari);

  if (
    tanggal.getFullYear() !== tahun ||
    tanggal.getMonth() !== bulan - 1 ||
    tanggal.getDate() !== hari
  ) {
    return null;
  }

  return tanggal;
}

/** Memeriksa apakah tanggal `YYYY-MM-DD` berada dalam rentang hari, minggu (Senin-Minggu), atau bulan berjalan. */
export function apakahDalamRentangWaktu(
  tanggalIso: string,
  rentang: RentangFilterWaktu,
  patokanSekarang: Date = new Date(),
): boolean {
  const target = parseTanggalIsoLokal(tanggalIso);
  if (!target) return false;

  const tahunPatokan = patokanSekarang.getFullYear();
  const bulanPatokan = patokanSekarang.getMonth();
  const hariPatokan = patokanSekarang.getDate();

  if (rentang === 'hari') {
    return (
      target.getFullYear() === tahunPatokan &&
      target.getMonth() === bulanPatokan &&
      target.getDate() === hariPatokan
    );
  }

  if (rentang === 'minggu') {
    const awalMinggu = new Date(tahunPatokan, bulanPatokan, hariPatokan);
    const akhirMinggu = new Date(tahunPatokan, bulanPatokan, hariPatokan + 6);
    return target >= awalMinggu && target <= akhirMinggu;
  }

  return (
    target.getFullYear() === tahunPatokan &&
    target.getMonth() === bulanPatokan
  );
}

/** Menghitung jumlah UID praktikan unik lintas kelas yang dikelola Aslab. */
export function hitungPraktikanUnik(
  daftarKelas: { pesertaIds: string[] }[],
): number {
  const unik = new Set<string>();
  for (const kelas of daftarKelas) {
    for (const uid of kelas.pesertaIds) {
      const bersih = uid.trim();
      if (bersih) {
        unik.add(bersih);
      }
    }
  }
  return unik.size;
}
