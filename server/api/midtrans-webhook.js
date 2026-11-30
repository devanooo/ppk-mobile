// Callback/webhook Midtrans.
//
// POST /api/midtrans-webhook
//
// Status pembayaran TIDAK dipercaya dari client. Status hanya berubah di sini,
// setelah signature diverifikasi dengan Server Key.
//
//   Midtrans -> endpoint ini -> verifikasi signature -> update pembayaran/tagihan
//
// Pengaturan: Midtrans Dashboard -> Settings -> Configuration ->
// Payment Notification URL = https://<domain>/api/midtrans-webhook

const { db } = require('../lib/admin');
const { petakanStatus, signatureSah } = require('../lib/midtrans');

async function tangani(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ pesan: 'Gunakan POST.' });
    return;
  }

  const badan = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

  if (!badan || typeof badan !== 'object') {
    res.status(400).json({ pesan: 'Badan permintaan tidak valid.' });
    return;
  }

  // Jangan pernah memperbarui data saat signature tidak cocok.
  if (!signatureSah(badan)) {
    res.status(403).json({ pesan: 'Signature tidak valid.' });
    return;
  }

  const { order_id } = badan;

  if (typeof order_id !== 'string' || !order_id) {
    res.status(400).json({ pesan: 'order_id tidak valid.' });
    return;
  }

  const toko = db();
  const rujukanPembayaran = toko.collection('pembayaran').doc(order_id);
  const pembayaranDokumen = await rujukanPembayaran.get();

  if (!pembayaranDokumen.exists) {
    res.status(404).json({ pesan: 'Pembayaran tidak ditemukan.' });
    return;
  }

  const pembayaran = pembayaranDokumen.data();
  const status = petakanStatus(badan);

  // Callback Midtrans bisa datang berulang; jangan menimpa status akhir.
  if (pembayaran.status === 'success' && status !== 'success') {
    res.status(200).json({ ok: true, dilewati: true });
    return;
  }

  await toko.runTransaction(async (transaksi) => {
    const rujukanTagihan = toko.collection('tagihan').doc(pembayaran.tagihanId);
    const tagihanDokumen = await transaksi.get(rujukanTagihan);

    transaksi.update(rujukanPembayaran, {
      status,
      dibayarPada: status === 'success' ? new Date() : null,
    });

    if (!tagihanDokumen.exists) return;

    const tagihan = tagihanDokumen.data();
    if (tagihan.status === 'dibayar') return;

    // Status kehadiran tidak pernah diubah oleh pembayaran (BR-S4-17).
    if (status === 'success') {
      transaksi.update(rujukanTagihan, { status: 'dibayar' });
    } else if (status === 'failed') {
      transaksi.update(rujukanTagihan, { status: 'gagal' });
    }
  });

  res.status(200).json({ ok: true, status, orderId: order_id });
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
