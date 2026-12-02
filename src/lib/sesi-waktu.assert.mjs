// Pemeriksaan otomatis validasi waktu pembukaan dan penutupan sesi pada zona Asia/Jakarta.
//
// Jalankan: node src/lib/sesi-waktu.assert.mjs

import {
  validasiWaktuBukaSesi,
  validasiWaktuSesi,
  validasiWaktuTutupSesi,
} from './sesi.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const sesiPagi = {
  tanggal: '2026-12-02',
  jamMulai: '07:00',
  jamSelesai: '09:00',
};

const sesiSiang = {
  tanggal: '2026-12-02',
  jamMulai: '12:00',
  jamSelesai: '14:00',
};

const sesiMalam = {
  tanggal: '2026-12-02',
  jamMulai: '19:00',
  jamSelesai: '21:00',
};

const sesiLewatBatas = {
  tanggal: '2026-12-02',
  jamMulai: '19:00',
  jamSelesai: '21:30',
};

// 1. Uji pembukaan sesi pada 06.59, 07.00, 12.00, 20.59, 21.00, dan 21.01 WIB.
const hasil0659 = validasiWaktuBukaSesi(
  sesiPagi,
  new Date('2026-12-02T06:59:00+07:00'),
);
pastikan(!hasil0659.ok, '06.59 WIB harus ditolak walau masuk toleransi 15 menit');
pastikan(
  hasil0659.pesan.includes('07.00'),
  'pesan 06.59 WIB harus menyebut batas 07.00 WIB',
);

pastikan(
  validasiWaktuBukaSesi(sesiPagi, new Date('2026-12-02T07:00:00+07:00')).ok,
  '07.00 WIB harus diizinkan membuka sesi',
);

pastikan(
  validasiWaktuBukaSesi(sesiSiang, new Date('2026-12-02T12:00:00+07:00')).ok,
  '12.00 WIB harus diizinkan membuka sesi',
);

pastikan(
  validasiWaktuBukaSesi(sesiMalam, new Date('2026-12-02T20:59:00+07:00')).ok,
  '20.59 WIB harus diizinkan membuka sesi',
);

pastikan(
  validasiWaktuBukaSesi(sesiMalam, new Date('2026-12-02T21:00:00+07:00')).ok,
  '21.00 WIB harus diizinkan membuka sesi',
);

const hasil2101 = validasiWaktuBukaSesi(
  sesiLewatBatas,
  new Date('2026-12-02T21:01:00+07:00'),
);
pastikan(!hasil2101.ok, '21.01 WIB harus ditolak membuka sesi');
pastikan(
  hasil2101.pesan.includes('21.00'),
  'pesan 21.01 WIB harus menyebut batas 21.00 WIB',
);

// 2. Penutupan manual tetap berjalan setelah pukul 21.00 WIB.
pastikan(
  validasiWaktuTutupSesi(sesiMalam, new Date('2026-12-02T21:01:00+07:00')).ok,
  'penutupan manual pada 21.01 WIB harus tetap berjalan',
);
pastikan(
  validasiWaktuTutupSesi(sesiMalam, new Date('2026-12-02T23:59:00+07:00')).ok,
  'penutupan manual pada 23.59 WIB pada tanggal sesi harus tetap berjalan',
);
pastikan(
  !validasiWaktuTutupSesi(sesiMalam, new Date('2026-12-02T18:59:00+07:00')).ok,
  'penutupan sesi sebelum jam mulai harus ditolak',
);

// 3. Validasi pembuatan/pengeditan jadwal sesi Aslab (07.00-21.00 WIB).
pastikan(
  !validasiWaktuSesi({
    hari: 'Rabu',
    tanggal: '2026-12-02',
    jamMulai: '06:59',
    jamSelesai: '09:00',
  }).ok,
  'jadwal Aslab mulai 06:59 harus ditolak',
);
pastikan(
  validasiWaktuSesi({
    hari: 'Rabu',
    tanggal: '2026-12-02',
    jamMulai: '07:00',
    jamSelesai: '09:00',
  }).ok,
  'jadwal Aslab 07:00-09:00 harus diterima',
);
pastikan(
  validasiWaktuSesi({
    hari: 'Rabu',
    tanggal: '2026-12-02',
    jamMulai: '19:00',
    jamSelesai: '21:00',
  }).ok,
  'jadwal Aslab 19:00-21:00 harus diterima',
);
pastikan(
  !validasiWaktuSesi({
    hari: 'Rabu',
    tanggal: '2026-12-02',
    jamMulai: '19:00',
    jamSelesai: '21:01',
  }).ok,
  'jadwal Aslab selesai 21:01 harus ditolak',
);

console.log(`OK ${jumlah} pemeriksaan waktu sesi Asia/Jakarta`);
