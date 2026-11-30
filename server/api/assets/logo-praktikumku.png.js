// Menyajikan logo PraktikumKU untuk gambar besar notifikasi Android (DVN-29).
//
// GET /assets/logo-praktikumku.png
//
// Perangkat mengunduh gambar ini sendiri, jadi harus bisa diakses publik tanpa
// token. Endpoint sengaja hanya melayani satu berkas: tidak ada pembacaan path
// dari request, sehingga tidak ada celah path traversal.

const fs = require('fs');
const path = require('path');

// server/api/assets/x.js -> naik tiga level ke root repo, lalu assets/images.
const BERKAS = path.join(
  __dirname,
  '..',
  '..',
  '..',
  'assets',
  'images',
  'logo-praktikumku.png',
);

// Cache lama: logo hampir tidak pernah berubah, dan gambar yang sama diminta
// setiap notifikasi dikirim.
const CACHE = 'public, max-age=604800, immutable';

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ pesan: 'Gunakan GET.' });
    return;
  }

  let gambar;

  try {
    gambar = await fs.promises.readFile(BERKAS);
  } catch {
    res.status(404).json({ pesan: 'Logo tidak tersedia.' });
    return;
  }

  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', CACHE);
  res.status(200).send(gambar);
};
