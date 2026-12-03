// Endpoint pembuatan transaksi pembayaran Midtrans Snap.
//
// POST /api/pembayaran  { tagihanId }
//
// Alur: client minta token ke sini, server membuat transaksi dengan Server Key,
// client membuka halaman Snap, Midtrans mengirim callback ke
// `/api/midtrans-webhook`, server memverifikasi lalu memperbarui status.
//
// Server Key hanya dibaca dari environment Vercel dan tidak pernah dikirim ke
// client. Respons endpoint ini hanya berisi `token` dan `redirect_url` Snap.

const snap = require('midtrans-client');

const { db, pemanggilDari } = require('../lib/admin');

function klienSnap() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error('MIDTRANS_SERVER_KEY belum diatur.');
  }

  return new snap.Snap({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey,
    clientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  });
}

/** Midtrans membatasi `order_id` 50 karakter dan unik per transaksi. */
function buatOrderId(tagihanId, percobaan) {
  const akhiran = `_${percobaan}`;
  const maksAwalan = Math.max(0, 50 - akhiran.length);
  return `${String(tagihanId).slice(0, maksAwalan)}${akhiran}`.slice(0, 50);
}

async function tangani(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ pesan: 'Gunakan POST.' });
    return;
  }

  const pemanggil = await pemanggilDari(req);
  if (!pemanggil) {
    res.status(401).json({ pesan: 'Token tidak ada atau tidak valid.' });
    return;
  }

  const badan = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const { tagihanId } = badan || {};

  if (typeof tagihanId !== 'string' || !tagihanId) {
    res.status(400).json({ pesan: 'tagihanId wajib diisi.' });
    return;
  }

  const toko = db();
  const rujukanTagihan = toko.collection('tagihan').doc(tagihanId);
  const tagihanDokumen = await rujukanTagihan.get();

  if (!tagihanDokumen.exists) {
    res.status(404).json({ pesan: 'Tagihan tidak ditemukan.' });
    return;
  }

  const tagihan = tagihanDokumen.data();

  if (tagihan.praktikanId !== pemanggil.uid) {
    res.status(403).json({ pesan: 'Tagihan ini bukan milikmu.' });
    return;
  }

  if (tagihan.status === 'dibayar') {
    res.status(409).json({ pesan: 'Tagihan sudah dibayar.' });
    return;
  }

  if (!Number.isFinite(tagihan.nominal) || tagihan.nominal <= 0) {
    res.status(409).json({ pesan: 'Nominal tagihan tidak valid.' });
    return;
  }

  const penggunaDokumen = await toko.collection('users').doc(pemanggil.uid).get();
  const pengguna = penggunaDokumen.exists ? penggunaDokumen.data() : {};

  const snapKlien = klienSnap();
  const orderId = buatOrderId(tagihanId, Date.now());

  const transaksi = await snapKlien.createTransaction({
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(tagihan.nominal),
    },
    item_details: [
      {
        id: String(tagihanId).slice(0, 50),
        price: Math.round(tagihan.nominal),
        quantity: 1,
        name: 'Denda keterlambatan praktikum',
      },
    ],
    customer_details: {
      first_name: String(pengguna.nama || 'Praktikan').slice(0, 50),
      email: pemanggil.email || undefined,
    },
  });

  const sekarang = new Date();
  const laboratoriumId = tagihan.laboratoriumId || tagihan.labId || '';
  const mataKuliahId = tagihan.mataKuliahId || '';

  await toko.collection('pembayaran').doc(orderId).create({
    tagihanId,
    orderId,
    praktikanId: pemanggil.uid,
    mataKuliahId,
    laboratoriumId,
    nominal: Math.round(tagihan.nominal),
    status: 'pending',
    dibuatPada: sekarang,
  });

  await rujukanTagihan.update({
    status: 'pending',
    diperbaruiPada: sekarang,
  });

  res.status(201).json({
    ok: true,
    orderId,
    token: transaksi.token,
    redirect_url: transaksi.redirect_url,
  });
}

module.exports = async function handler(req, res) {
  try {
    await tangani(req, res);
  } catch (galat) {
    const pesan =
      galat instanceof Error ? galat.message : 'Terjadi kesalahan di server.';

    res.status(500).json({ pesan });
  }
};
