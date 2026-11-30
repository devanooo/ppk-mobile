// Pemeriksaan otomatis aturan denda (DVN-01, DVN-03).
//
// Jalankan: node src/lib/denda-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase. Angka acuan mengikuti
// docs/decisions/sprint-4-technical-decisions.md bagian 7: Rp10.000, grace 15 menit.

import {
  KONFIGURASI_DENDA_BAWAAN,
  dibebaskanDariDenda,
  hitungDenda,
  kunciIdempotensiTagihan,
} from './denda.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const mulai = new Date('2026-11-30T13:00:00+07:00');
const menit = (n) => new Date(mulai.getTime() + n * 60_000);
const denda = (n, opsi = {}) =>
  hitungDenda({ waktuPresensi: menit(n), sesiMulai: mulai, ...opsi });

// Konfigurasi bawaan harus sama dengan keputusan PM, bukan angka lain.
pastikan(KONFIGURASI_DENDA_BAWAAN.nominal === 10000, 'nominal bawaan Rp10.000');
pastikan(
  KONFIGURASI_DENDA_BAWAAN.gracePeriodMenit === 15,
  'grace period bawaan 15 menit',
);

// Presensi lebih awal: bukan keterlambatan, tidak menit negatif.
let hasil = denda(-5);
pastikan(!hasil.terlambat, 'presensi lebih awal bukan terlambat');
pastikan(hasil.menitTerlambat === 0, 'menit terlambat tidak boleh negatif');
pastikan(hasil.nominalDenda === 0, 'presensi lebih awal tanpa denda');

// Tepat di jam mulai: tepat waktu.
hasil = denda(0);
pastikan(!hasil.terlambat && hasil.nominalDenda === 0, 'tepat waktu tanpa denda');

// Di tengah grace period: belum terlambat walau selisih tercatat.
hasil = denda(10);
pastikan(!hasil.terlambat, 'menit ke-10 masih dalam grace 15');
pastikan(hasil.menitTerlambat === 10, 'selisih penuh tetap tercatat');
pastikan(hasil.nominalDenda === 0, 'di dalam grace tanpa denda');

// Tepat di batas grace: masih dianggap tepat waktu (batas eksklusif).
hasil = denda(15);
pastikan(!hasil.terlambat, 'tepat 15 menit masih toleransi');
pastikan(hasil.nominalDenda === 0, 'tepat 15 menit tanpa denda');

// Lewat batas grace: kena denda satu kali, bukan dikali menit.
hasil = denda(15.5);
pastikan(hasil.terlambat, 'lewat 15 menit harus terlambat');
pastikan(hasil.menitTerlambat === 15, 'menit terlambat dibulatkan ke bawah');
pastikan(hasil.nominalDenda === 10000, 'denda per kejadian, bukan per menit');

// Jauh terlambat: nominal tetap satu kali.
hasil = denda(120);
pastikan(hasil.terlambat, 'terlambat 2 jam tetap terlambat');
pastikan(hasil.nominalDenda === 10000, 'nominal tidak tumbuh mengikuti menit');

// Konfigurasi bisa ditimpa tanpa mengubah modul.
hasil = denda(12, { konfigurasi: { gracePeriodMenit: 5, nominal: 25000 } });
pastikan(hasil.terlambat, 'grace 5 menit membuat menit ke-12 terlambat');
pastikan(hasil.nominalDenda === 25000, 'nominal mengikuti konfigurasi');
hasil = denda(12, { konfigurasi: { gracePeriodMenit: 30 } });
pastikan(!hasil.terlambat, 'grace 30 menit membuat menit ke-12 aman');

// Izin disetujui membebaskan denda tanpa mengubah selisih waktu.
hasil = denda(60, { izinDisetujui: true });
pastikan(!hasil.terlambat, 'izin disetujui membebaskan keterlambatan');
pastikan(hasil.nominalDenda === 0, 'izin disetujui membebaskan nominal');
pastikan(hasil.menitTerlambat === 60, 'izin tidak menghapus catatan waktu');

// Status kehadiran yang bebas denda.
pastikan(dibebaskanDariDenda({ statusKehadiran: 'excused-absence' }), 'excused-absence bebas denda');
pastikan(!dibebaskanDariDenda({ statusKehadiran: 'terlambat' }), 'terlambat kena denda');
pastikan(!dibebaskanDariDenda({ statusKehadiran: 'hadir' }), 'hadir tidak bebas otomatis');
pastikan(!dibebaskanDariDenda({}), 'tanpa konteks tidak bebas denda');

// Kunci idempotensi: satu tagihan per praktikan per sesi.
pastikan(
  kunciIdempotensiTagihan('uid-1', 'sesi-1') === 'denda_sesi-1_uid-1',
  'format kunci idempotensi sesuai',
);
pastikan(
  kunciIdempotensiTagihan('uid-1', 'sesi-1') === kunciIdempotensiTagihan('uid-1', 'sesi-1'),
  'kunci sama untuk kejadian yang sama',
);
pastikan(
  kunciIdempotensiTagihan('uid-1', 'sesi-1') !== kunciIdempotensiTagihan('uid-2', 'sesi-1'),
  'praktikan berbeda menghasilkan kunci berbeda',
);
pastikan(
  kunciIdempotensiTagihan('uid-1', 'sesi-1') !== kunciIdempotensiTagihan('uid-1', 'sesi-2'),
  'sesi berbeda menghasilkan kunci berbeda',
);

// Membandingkan instan Date sehingga zona waktu tidak menggeser hasil.
hasil = hitungDenda({
  waktuPresensi: new Date('2026-11-30T06:20:00Z'),
  sesiMulai: new Date('2026-11-30T06:00:00Z'),
});
pastikan(hasil.menitTerlambat === 20, 'zona waktu tidak menggeser selisih');
pastikan(hasil.nominalDenda === 10000, 'zona waktu tidak menggeser nominal');

console.log(`OK ${jumlah} pemeriksaan denda`);
