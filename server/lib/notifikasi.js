// Penyusunan pesan notifikasi (DVN-14, DVN-15, DVN-16).
//
// Dipisah dari `api/notifikasi.js` supaya bisa diperiksa tanpa Firebase dan
// tanpa jaringan, sama seperti `server/lib/denda.js`.
//
// Endpoint tetap satu (`POST /api/notifikasi`). Tipe baru hanya menambah cabang,
// bukan endpoint duplikat — sesuai docs/decisions/sprint-4-technical-decisions.md
// bagian 6.

const TIPE_NOTIFIKASI = [
  'sesi-dibuka',
  'jadwal-berubah',
  'izin-diajukan',
  'izin-disetujui',
  'izin-ditolak',
  'tagihan-baru',
  'pembayaran-berhasil',
  'pembayaran-gagal',
];

// Tipe yang butuh `praktikanId` karena penerimanya bukan pemilik sesi.
const TIPE_BUTUH_PRAKTIKAN = new Set(['izin-disetujui', 'izin-ditolak']);

function butuhPraktikan(tipe) {
  return TIPE_BUTUH_PRAKTIKAN.has(tipe);
}

/** Nominal rupiah tanpa desimal, disusun manual agar tidak bergantung locale. */
function rupiah(nominal) {
  if (!Number.isFinite(nominal)) return 'Rp-';

  const bulat = Math.round(Math.abs(nominal));
  const ribuan = String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${nominal < 0 ? '-' : ''}Rp${ribuan}`;
}

/**
 * Satu notifikasi per kejadian per penerima. Dipakai sebagai ID dokumen
 * `peristiwaNotifikasi` supaya pengiriman berulang dilewati.
 */
function kunciNotifikasi(tipe, referensiId, penerimaId) {
  return [tipe, referensiId, penerimaId || ''].join(':');
}

/**
 * Menyusun judul dan isi notifikasi.
 *
 * Notifikasi `pembayaran-gagal` tidak boleh menyiratkan lunas: tagihan masih
 * harus dibayar, dan status kehadiran tidak berubah karena pembayaran.
 */
function susunPesanNotifikasi(tipe, { kelas = {}, sesi = {}, tagihan = {} } = {}) {
  const namaKelas = kelas.nama || 'Praktikum';
  const nominal = rupiah(tagihan.nominal);

  if (tipe === 'tagihan-baru') {
    return {
      title: 'Tagihan denda baru',
      body: `Denda ${nominal} untuk ${namaKelas} menunggu pembayaran.`,
    };
  }

  if (tipe === 'pembayaran-berhasil') {
    return {
      title: 'Pembayaran berhasil',
      body: `Denda ${nominal} untuk ${namaKelas} sudah dibayar.`,
    };
  }

  if (tipe === 'pembayaran-gagal') {
    return {
      title: 'Pembayaran gagal',
      body: `Pembayaran ${nominal} untuk ${namaKelas} belum selesai. Tagihan masih harus dibayar.`,
    };
  }

  return susunPesanLama(tipe, { kelas, sesi, namaKelas });
}

/** Tipe Sprint 3: perilaku dipertahankan apa adanya. */
function susunPesanLama(tipe, { sesi, namaKelas }) {
  if (tipe === 'sesi-dibuka') {
    return {
      title: 'Presensi dibuka',
      body: `${namaKelas} · ${sesi.hari}, ${sesi.tanggal} ${sesi.jamMulai}`,
    };
  }

  if (tipe === 'jadwal-berubah') {
    return {
      title: 'Jadwal sesi berubah',
      body: `${namaKelas} menjadi ${sesi.hari}, ${sesi.tanggal} ${sesi.jamMulai}–${sesi.jamSelesai}`,
    };
  }

  if (tipe === 'izin-disetujui') {
    return {
      title: 'Izin disetujui',
      body: `Pengajuan izin ${namaKelas} pada ${sesi.tanggal} disetujui.`,
    };
  }

  return {
    title: 'Izin ditolak',
    body: `Pengajuan izin ${namaKelas} pada ${sesi.tanggal} ditolak.`,
  };
}

module.exports = {
  TIPE_NOTIFIKASI,
  butuhPraktikan,
  kunciNotifikasi,
  susunPesanNotifikasi,
};
