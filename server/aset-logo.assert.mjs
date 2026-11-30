// Pemeriksaan otomatis endpoint logo notifikasi (DVN-29).
//
// Jalankan: node server/aset-logo.assert.mjs
//
// Endpoint dibaca sebagai modul biasa; fs nyata dipakai karena logo memang ada.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const handler = require('./api/assets/logo-praktikumku.png.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

function tanggapanPalsu() {
  const kepala = {};
  return {
    setHeader(kunci, nilai) {
      kepala[kunci] = nilai;
    },
    status(kode) {
      this._kode = kode;
      return this;
    },
    send(isi) {
      this._isi = isi;
    },
    json(objek) {
      this._json = objek;
    },
    kepala,
  };
}

// GET: logo dikirim sebagai PNG.
let res = tanggapanPalsu();
await handler({ method: 'GET' }, res);
pastikan(res._kode === 200, 'GET menghasilkan 200');
pastikan(res.kepala['Content-Type'] === 'image/png', 'tipe konten PNG');
pastikan(
  Buffer.isBuffer(res._isi) && res._isi.length > 1000,
  'isi adalah berkas gambar',
);
pastikan(
  /max-age=/.test(res.kepala['Cache-Control']),
  'cache diatur supaya unduhan tidak berulang',
);

// HEAD: tidak mengirim isi, tapi tetap 200.
res = tanggapanPalsu();
await handler({ method: 'HEAD' }, res);
pastikan(res._kode === 200, 'HEAD menghasilkan 200');

// POST ditolak.
res = tanggapanPalsu();
await handler({ method: 'POST' }, res);
pastikan(res._kode === 405, 'POST ditolak 405');

// Jalur logo yang dirujuk modul pesan-push harus sama dengan endpoint ini.
const { JALUR_LOGO } = require('./lib/pesan-push.js');
pastikan(
  JALUR_LOGO === '/api/assets/logo-praktikumku.png',
  'jalur di pesan-push sama dengan endpoint',
);

console.log(`OK ${jumlah} pemeriksaan aset logo`);
