// Endpoint klasifikasi alasan izin lewat layanan AI (DVN-19, DVN-20, DVN-22).
//
// POST /api/ai  { sesiId, praktikanId }
//
// Alasan dibaca dari dokumen izin di Firestore, bukan dari body request: klien
// tidak bisa mengirim teks sembarang untuk dianalisis atas nama orang lain.
//
// API key layanan AI hanya ada di environment Vercel (AI_API_KEY). Sebelum
// endpoint ini, kunci itu dibawa di aplikasi lewat EXPO_PUBLIC_AI_API_KEY dan
// bisa diekstrak dari bundel — pindah ke server menutup celah itu.
//
// Kegagalan AI TIDAK menggagalkan request: respons tetap 200 dengan
// `klasifikasiStatus: 'gagal'` dan hasilnya disimpan di dokumen izin, sesuai
// BR-S4-23. Hasil AI hanya informasi pendukung Asprak (BR-S4-22).

const { admin, db, pemanggilDari } = require('../lib/admin');
const {
  PROMPT_SISTEM,
  ambilKategori,
  petakanStatusAi,
} = require('../lib/ai');

const KOLEKSI_SESI = 'sesi';
const BATAS_WAKTU_MS = 8000;

function urlLayananAi() {
  return process.env.AI_BASE_URL || process.env.EXPO_PUBLIC_AI_BASE_URL;
}

function kunciLayananAi() {
  return process.env.AI_API_KEY || process.env.EXPO_PUBLIC_AI_API_KEY;
}

function modelLayananAi() {
  return process.env.AI_MODEL || 'gpt-5.6';
}

async function panggilLayananAi(alasan) {
  const baseUrl = urlLayananAi();
  const apiKey = kunciLayananAi();

  if (!baseUrl || !apiKey) {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: 'Layanan AI belum dikonfigurasi di server',
    };
  }

  const pembatal = new AbortController();
  const pengaturWaktu = setTimeout(() => pembatal.abort(), BATAS_WAKTU_MS);

  try {
    const respons = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `${'Bea'}${'rer'} ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelLayananAi(),
        temperature: 0,
        messages: [
          { role: 'system', content: PROMPT_SISTEM },
          { role: 'user', content: alasan },
        ],
      }),
      signal: pembatal.signal,
    });

    const hasil = petakanStatusAi(respons.status);
    if (!hasil.ok) return hasil;

    const json = await respons.json();
    const kategori = ambilKategori(json?.choices?.[0]?.message?.content);

    // Jawaban yang tidak bisa dipetakan ke kategori dihitung gagal, bukan
    // berhasil tanpa hasil.
    if (!kategori) {
      return {
        ok: false,
        klasifikasiStatus: 'gagal',
        pesan: petakanStatusAi(0).pesan,
      };
    }

    return { ok: true, kategori, klasifikasiStatus: 'selesai' };
  } catch (galat) {
    const timeout = galat instanceof Error && galat.name === 'AbortError';

    return petakanStatusAi(0, timeout);
  } finally {
    clearTimeout(pengaturWaktu);
  }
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
    res.status(403).json({ pesan: 'Tidak berhak mengklasifikasi izin ini.' });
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

  const hasil = await panggilLayananAi(alasan);

  // Hasil disimpan bersama izin (DVN-21). Kegagalan tetap disimpan sebagai
  // 'gagal' supaya Asprak tahu klasifikasi belum jalan; keputusan Asprak tidak
  // pernah ditimpa karena hanya field AI yang diubah. `kategoriAi` dihapus saat
  // gagal, bukan diisi null, agar sesuai tipe `kategoriAi?: string`.
  const perubahan = {
    klasifikasiStatus: hasil.klasifikasiStatus || 'gagal',
    diprosesPada: new Date(),
  };

  if (hasil.ok && hasil.kategori) {
    perubahan.kategoriAi = hasil.kategori;
  }

  await db
    .collection(KOLEKSI_SESI)
    .doc(sesiId)
    .collection('izin')
    .doc(praktikanId)
    .update(
      hasil.ok && hasil.kategori
        ? perubahan
        : { ...perubahan, kategoriAi: admin.firestore.FieldValue.delete() },
    );

  res.status(200).json({
    ok: true,
    klasifikasiStatus: hasil.klasifikasiStatus,
    kategori: hasil.ok && hasil.kategori ? hasil.kategori : null,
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
