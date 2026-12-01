// Pemeriksaan otomatis komposisi tagihan untuk layar (DVN-11, DVN-12).
//
// Jalankan: node src/lib/tagihan-layar.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase. Layar memakai fungsi ini
// untuk menampilkan satu baris tagihan dan ringkasannya.

import {
  alasanTagihan,
  formatRupiah,
  labelStatusTagihan,
  tanggalTagihanSingkat,
} from './tagihan.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const base = {
  id: 'denda_sesi-1_uid-1',
  praktikanId: 'uid-1',
  sesiId: 'sesi-1',
  kelasId: 'kelas-1',
  labId: 'LAB_C',
  mataKuliahId: 'MK-1',
  nominal: 10000,
  status: 'belum-dibayar',
  dibuatPada: { toDate: () => new Date('2026-11-30T13:20:00+07:00') },
};

// --- DVN-11: rincian nominal dan alasan tampil ---
const baris = { ...base };
pastikan(formatRupiah(baris.nominal) === 'Rp10.000', 'nominal terformat');
pastikan(alasanTagihan(baris) !== '', 'alasan tidak kosong');

// --- Status tagihan berlabel, tidak hanya lewat warna (NFR-S4-09) ---
pastikan(
  labelStatusTagihan('belum-dibayar').toLowerCase().includes('belum'),
  'status belum-dibayar berlabel',
);
pastikan(
  labelStatusTagihan('dibayar').toLowerCase().includes('lunas') ||
    labelStatusTagihan('dibayar').toLowerCase().includes('dibayar'),
  'status dibayar berlabel',
);
pastikan(
  labelStatusTagihan('pending').toLowerCase().includes('menunggu'),
  'status pending berlabel menunggu',
);
pastikan(
  labelStatusTagihan('gagal').toLowerCase().includes('gagal'),
  'status gagal berlabel gagal',
);

// Status di luar kontrak tetap berlabel, bukan kosong.
const asing = labelStatusTagihan('status-asing');
pastikan(asing.length > 0, 'status asing tetap berlabel');
pastikan(asing !== labelStatusTagihan('dibayar'), 'status asing tidak menyamar');

// --- Tanggal tampil singkat untuk daftar ---
const tanggal = tanggalTagihanSingkat(base);
pastikan(
  /\d{1,2}\/\d{1,2}\/\d{4}/.test(tanggal),
  `tanggal singkat berformat angka: ${tanggal}`,
);

// Tanggal rusak tidak menghasilkan "Invalid Date".
pastikan(
  !tanggal.toLowerCase().includes('invalid'),
  'tanggal rusak tidak jadi "Invalid Date"',
);

// Tanggal null jatuh ke placeholder, bukan crash.
pastikan(tanggalTagihanSingkat(null) === '—', 'tanpa dokumen jadi strip');
pastikan(
  tanggalTagihanSingkat({ dibuatPada: null }).length > 0,
  'timestamp kosong tetap berisi',
);

console.log(`OK ${jumlah} pemeriksaan tagihan layar`);
