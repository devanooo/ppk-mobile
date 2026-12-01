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
  namaPraktikan: string;
};

export type PayloadBulkAsprak = {
  nomorInduk: string;
  namaKelas: string;
  namaAsprak: string;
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
      'nim,nama_kelas,nama_praktikan',
      '24060123120001,Dasar Pemrograman - Kelas A,Raka Pratama',
      '24060123120002,Dasar Pemrograman - Kelas B,Sinta Dewi',
    ].join('\n'),
    contohBermasalah: [
      'nim,nama_kelas,nama_praktikan',
      '24060123120001,Dasar Pemrograman - Kelas A,Raka Pratama',
      '2406012312,Dasar Pemrograman - Kelas A,NIM Kurang',
      '24060123120009,Kelas Tidak Ada,Tanpa Kelas',
    ].join('\n'),
  },
  asprak: {
    namaFile: 'template-bulk-asprak-kelas.csv',
    judul: 'Template Asprak ke Lab (Kelas)',
    isi: [
      'nomor_induk,nama_kelas,nama_asprak',
      '24060121120001,Dasar Pemrograman - Kelas A,Bima Sakti',
      '24060121120002,Dasar Pemrograman - Kelas A,Nadia Putri',
    ].join('\n'),
    contohBermasalah: [
      'nomor_induk,nama_kelas,nama_asprak',
      '24060121120001,Dasar Pemrograman - Kelas A,Bima Sakti',
      ',Dasar Pemrograman - Kelas A,Tanpa Nomor Induk',
      '24060121120099,Kelas Tidak Ada,Asprak Baru',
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
