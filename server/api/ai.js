// Endpoint analisis sentimen alasan izin (DVN-19, DVN-20, DVN-21, DVN-22).
//
// POST /api/ai  { sesiId, praktikanId }
//
// Alasan dibaca dari dokumen izin di Firestore, bukan dari body request: klien
// tidak bisa mengirim teks sembarang untuk dianalisis atas nama orang lain.
//
// Inference memakai `server/lib/sentiment.js` dan `server/lib/model-edom.json`
// di server, lalu hasilnya disimpan ke `hasilAnalisisAi` pada dokumen izin.
//
// Kegagalan AI TIDAK menggagalkan request: respons tetap 200 dengan
// `klasifikasiStatus: 'gagal'` dan hasilnya disimpan di dokumen izin, sesuai
// BR-S4-23. Hasil AI hanya informasi pendukung Asprak (BR-S4-22).

const { admin, db, pemanggilDari } = require('../lib/admin');
const { analisisSentimenIzin } = require('../lib/ai');

const KOLEKSI_SESI = 'sesi';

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
  const { sesiId, praktikanId } = badan || {};

  if (typeof sesiId !== 'string' || !sesiId) {
    res.status(400).json({ pesan: 'sesiId wajib diisi.' });
    return;
  }

  if (typeof praktikanId !== 'string' || !praktikanId) {
    res.status(400).json({ pesan: 'praktikanId wajib diisi.' });
    return;
  }

  // Pemanggil adalah praktikan pemilik izin, atau Asprak pemilik sesi.
  const sesiDokumen = await db.collection(KOLEKSI_SESI).doc(sesiId).get();
  if (!sesiDokumen.exists) {
    res.status(404).json({ pesan: 'Sesi tidak ditemukan.' });
    return;
  }

  const sesi = sesiDokumen.data();
  const boleh = pemanggil.uid === praktikanId || pemanggil.uid === sesi.asistenId;

  if (!boleh) {
    res.status(403).json({ pesan: 'Tidak berhak menganalisis izin ini.' });
    return;
  }

  const izinDokumen = await db
    .collection(KOLEKSI_SESI)
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId)
    .get();

  if (!izinDokumen.exists) {
    res.status(404).json({ pesan: 'Pengajuan izin tidak ditemukan.' });
    return;
  }

  const izin = izinDokumen.data();
  const alasan = typeof izin.alasan === 'string' ? izin.alasan.trim() : '';

  if (!alasan) {
    res.status(400).json({ pesan: 'Alasan izin kosong.' });
    return;
  }

  const hasil = analisisSentimenIzin(alasan);
  const dianalisisPada = new Date();

  const hasilAnalisisAi =
    hasil.ok && hasil.hasilAnalisisAi
      ? { ...hasil.hasilAnalisisAi, dianalisisPada }
      : null;

  await db
    .collection(KOLEKSI_SESI)
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId)
    .update(
      hasilAnalisisAi
        ? {
            klasifikasiStatus: 'selesai',
            hasilAnalisisAi,
          }
        : {
            klasifikasiStatus: 'gagal',
            hasilAnalisisAi: admin.firestore.FieldValue.delete(),
          },
    );

  res.status(200).json({
    ok: true,
    klasifikasiStatus: hasil.klasifikasiStatus,
    hasilAnalisisAi: hasilAnalisisAi
      ? {
          ...hasil.hasilAnalisisAi,
          dianalisisPada: dianalisisPada.toISOString(),
        }
      : null,
    pesan: hasil.ok ? undefined : hasil.pesan,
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
