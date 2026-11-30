// Pemeriksaan otomatis webhook Midtrans.
//
// Jalankan: node server/webhook.assert.mjs
//
// Tanpa Firebase, tanpa jaringan. Hanya pemetaan status dan verifikasi signature.

import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-uji';

const { petakanStatus, signatureSah } = require('./lib/midtrans.js');

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

// --- Pemetaan status Midtrans ke tiga status kontrak ---
const peta = (transaction_status, fraud_status) =>
  petakanStatus({ transaction_status, fraud_status });

pastikan(peta('settlement') === 'success', 'settlement lunas');
pastikan(peta('capture', 'accept') === 'success', 'capture accept lunas');
pastikan(peta('capture', 'challenge') === 'pending', 'capture challenge pending');
pastikan(peta('pending') === 'pending', 'pending tetap pending');
pastikan(peta('deny') === 'failed', 'deny gagal');
pastikan(peta('cancel') === 'failed', 'cancel gagal');
pastikan(peta('expire') === 'failed', 'expire gagal');
pastikan(peta('failure') === 'failed', 'failure gagal');
pastikan(peta('status-asing') === 'pending', 'status tak dikenal tidak dianggap lunas');
pastikan(peta(undefined) === 'pending', 'status kosong tidak dianggap lunas');

// --- Verifikasi signature ---
const orderId = 'denda_s1_u1_1700000000000';
const statusCode = '200';
const gross = '10000.00';
const sah = createHash('sha512')
  .update(`${orderId}${statusCode}${gross}SB-Mid-server-uji`)
  .digest('hex');

pastikan(
  signatureSah({
    order_id: orderId,
    status_code: statusCode,
    gross_amount: gross,
    signature_key: sah,
  }),
  'signature benar diterima',
);

// Nominal diubah = payload palsu, harus ditolak.
pastikan(
  !signatureSah({
    order_id: orderId,
    status_code: statusCode,
    gross_amount: '1.00',
    signature_key: sah,
  }),
  'gross_amount diubah harus ditolak',
);

// Order lain memakai signature order ini = ditolak.
pastikan(
  !signatureSah({
    order_id: 'denda_s9_u9',
    status_code: statusCode,
    gross_amount: gross,
    signature_key: sah,
  }),
  'order_id lain harus ditolak',
);

pastikan(
  !signatureSah({
    order_id: orderId,
    status_code: statusCode,
    gross_amount: gross,
    signature_key: 'palsu',
  }),
  'signature palsu ditolak',
);

pastikan(
  !signatureSah({ order_id: orderId, status_code: statusCode, gross_amount: gross }),
  'signature kosong ditolak',
);

// Tanpa Server Key, tidak ada signature yang boleh dianggap sah.
const kunciAsli = process.env.MIDTRANS_SERVER_KEY;
delete process.env.MIDTRANS_SERVER_KEY;
pastikan(
  !signatureSah({
    order_id: orderId,
    status_code: statusCode,
    gross_amount: gross,
    signature_key: sah,
  }),
  'tanpa Server Key semua signature ditolak',
);
process.env.MIDTRANS_SERVER_KEY = kunciAsli;

console.log(`OK ${jumlah} pemeriksaan webhook`);
