// Aturan denda versi server (CommonJS).
//
// Cermin dari `src/lib/denda.ts`. Duplikasi ini disengaja: aplikasi memakai
// TypeScript + Firebase SDK, server Vercel memakai CommonJS tanpa build step.
// Agar tidak melenceng, `server/lib/denda-logic.assert.mjs` membandingkan
// kedua implementasi pada matriks input yang sama.

const NOMINAL_BAWAAN = 10000;
const GRACE_BAWAAN = 15;

function konfigurasiDenda() {
  const nominal = Number(process.env.DENDA_NOMINAL_RUPIAH);
  const grace = Number(process.env.DENDA_GRACE_MENIT);

  return {
    nominal: Number.isFinite(nominal) && nominal >= 0 ? nominal : NOMINAL_BAWAAN,
    gracePeriodMenit:
      Number.isFinite(grace) && grace >= 0 ? grace : GRACE_BAWAAN,
  };
}

/**
 * Menghitung keterlambatan presensi terhadap jam mulai sesi.
 *
 * @param {Date} waktuPresensi
 * @param {Date} sesiMulai
 * @param {{nominal?: number, gracePeriodMenit?: number}} [konfigurasi]
 */
function hitungDenda(waktuPresensi, sesiMulai, konfigurasi = {}) {
  const bawaan = konfigurasiDenda();
  const nominal = konfigurasi.nominal ?? bawaan.nominal;
  const gracePeriodMenit =
    konfigurasi.gracePeriodMenit ?? bawaan.gracePeriodMenit;

  const selisihMs = waktuPresensi.getTime() - sesiMulai.getTime();
  const menitTerlambat = Math.max(0, Math.floor(selisihMs / 60000));
  const terlambat = selisihMs > gracePeriodMenit * 60000;

  return {
    terlambat,
    menitTerlambat,
    nominalDenda: terlambat ? nominal : 0,
  };
}

/** Satu tagihan per praktikan per sesi. */
function kunciIdempotensiTagihan(praktikanId, sesiId) {
  return `denda_${sesiId}_${praktikanId}`;
}

module.exports = {
  GRACE_BAWAAN,
  NOMINAL_BAWAAN,
  hitungDenda,
  kunciIdempotensiTagihan,
};
