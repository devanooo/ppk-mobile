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
const { kirimPushKePenerima } = require('../lib/kirim-push');
const { aksiUntukTagihan, petakanStatus, signatureSah } = require('../lib/midtrans');
const { rencanaNotifikasiTagihan } = require('../lib/notifikasi-tagihan');

async function tangani(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ pesan: 'Gunakan POST.' });
    return;
  }

  const badan = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

  if (!badan || typeof badan !== 'object') {
    res.status(400).json({ pesan: 'Badan permintaan tidak valid.' });
    return;
  }

  // Ping uji dari Midtrans Dashboard memakai prefix `payment_notif_test_` dan
  // tidak pernah menyentuh data transaksi maupun tagihan di Firestore.
  if (
    typeof badan.order_id === 'string' &&
    badan.order_id.startsWith('payment_notif_test_')
  ) {
    res.status(200).json({ ok: true, uji: true });
    return;
  }

  // Jangan pernah memperbarui data saat signature tidak cocok.
  if (!signatureSah(badan)) {
    res.status(403).json({ pesan: 'Signature tidak valid.' });
    return;
  }

  const { order_id, payment_type, transaction_id } = badan;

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

  const sekarang = new Date();
  const perubahanPembayaran = {
    status,
    ...(typeof payment_type === 'string' && payment_type
      ? { metode: payment_type }
      : {}),
    ...(typeof transaction_id === 'string' && transaction_id
      ? { midtransTransactionId: transaction_id }
      : {}),
    ...(status === 'success' ? { diverifikasiPada: sekarang } : {}),
  };

  let tagihanData = null;

  await toko.runTransaction(async (transaksi) => {
    const rujukanTagihan = toko.collection('tagihan').doc(pembayaran.tagihanId);
    const tagihanDokumen = await transaksi.get(rujukanTagihan);

    transaksi.update(rujukanPembayaran, perubahanPembayaran);

    if (!tagihanDokumen.exists) return;

    tagihanData = tagihanDokumen.data();
    const aksi = aksiUntukTagihan({
      statusTagihan: tagihanData.status,
      statusBayar: status,
    });

    // Hanya status tagihan yang bergerak. `presensi` tidak pernah disentuh,
    // jadi status kehadiran tidak berubah karena pembayaran (BR-S4-17).
    if (aksi.ubahTagihan) {
      transaksi.update(rujukanTagihan, {
        status: aksi.statusBaru,
        diperbaruiPada: sekarang,
      });
    }
  });

  if ((status === 'success' || status === 'failed') && tagihanData) {
    const tipeNotif =
      status === 'success' ? 'pembayaran-berhasil' : 'pembayaran-gagal';
    let kelas = {};

    if (typeof tagihanData.kelasId === 'string' && tagihanData.kelasId) {
      try {
        const kelasDok = await toko
          .collection('kelas')
          .doc(tagihanData.kelasId)
          .get();
        if (kelasDok.exists) kelas = kelasDok.data();
      } catch {
        kelas = {};
      }
    }

    const rencana = rencanaNotifikasiTagihan({
      tipe: tipeNotif,
      tagihan: { ...tagihanData, id: pembayaran.tagihanId },
      kelas,
    });

    if (rencana.ok) {
      try {
        await kirimPushKePenerima({
          db: toko,
          kunci: rencana.kunci,
          penerima: rencana.penerima,
          judul: rencana.pesan.title,
          isi: rencana.pesan.body,
          data: { tipe: tipeNotif, tagihanId: rencana.referensiId },
        });
      } catch (galatNotif) {
        console.error('[midtrans-webhook] gagal kirim notifikasi:', galatNotif);
      }
    }
  }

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
