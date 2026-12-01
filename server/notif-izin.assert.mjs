// Pemeriksaan otomatis izin memicu notifikasi tagihan (DVN-14, DVN-15, DVN-16).
//
// Jalankan: node server/notif-izin.assert.mjs
//
// Tanpa Firebase, tanpa jaringan.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { bolehPicuNotifikasi } = require('./lib/notifikasi-tagihan.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const tagihan = { praktikanId: 'praktikan-1' };
const sesi = { asistenId: 'asprak-1' };

// tagihan-baru dipicu Asprak pemilik sesi, bukan praktikan.
pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi,
    uid: 'asprak-1',
  }) === true,
  'asprak pemilik sesi boleh memicu tagihan-baru',
);

// Praktikan sendiri juga boleh (mis. memicu ulang setelah gagal).
pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi,
    uid: 'praktikan-1',
  }) === true,
  'praktikan pemilik tagihan boleh memicu tagihan-baru',
);

// Asprak lain tidak boleh.
pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi,
    uid: 'asprak-2',
  }) === false,
  'asprak lain tidak boleh',
);

// Orang luar tidak boleh.
pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi,
    uid: 'orang-luar',
  }) === false,
  'orang luar tidak boleh',
);

// Pembayaran hanya boleh dipicu praktikan pemilik tagihan.
pastikan(
  bolehPicuNotifikasi({
    tipe: 'pembayaran-berhasil',
    tagihan,
    sesi,
    uid: 'praktikan-1',
  }) === true,
  'praktikan boleh memicu notifikasi pembayaran',
);
pastikan(
  bolehPicuNotifikasi({
    tipe: 'pembayaran-berhasil',
    tagihan,
    sesi,
    uid: 'asprak-1',
  }) === false,
  'asprak tidak boleh memicu notifikasi pembayaran praktikan',
);
pastikan(
  bolehPicuNotifikasi({
    tipe: 'pembayaran-gagal',
    tagihan,
    sesi,
    uid: 'asprak-1',
  }) === false,
  'asprak tidak boleh memicu notifikasi gagal',
);

// Tanpa uid tidak ada yang boleh.
pastikan(
  bolehPicuNotifikasi({ tipe: 'tagihan-baru', tagihan, sesi, uid: '' }) === false,
  'uid kosong ditolak',
);
pastikan(
  bolehPicuNotifikasi({ tipe: 'tagihan-baru', tagihan, sesi }) === false,
  'uid tidak ada ditolak',
);

// Sesi tanpa asprak tidak membuat siapa pun berhak lewat jalur asisten.
pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi: {},
    uid: 'asprak-1',
  }) === false,
  'sesi tanpa asistenId tidak memberi akses',
);

pastikan(
  bolehPicuNotifikasi({
    tipe: 'tagihan-baru',
    tagihan,
    sesi: { asistenId: 'aslab-1' },
    asprakAktif: ['asprak-2'],
    uid: 'asprak-2',
  }) === true,
  'asprak aktif dari penugasanAsprak boleh memicu tagihan-baru',
);

console.log(`OK ${jumlah} pemeriksaan izin notifikasi`);
