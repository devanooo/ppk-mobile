// Pemetaan respons AI di sisi server (DVN-19, DVN-22).
//
// Modul murni supaya bisa diperiksa `node server/ai.assert.mjs`. Pemanggilan
// HTTP ada di `api/ai.js`.
//
// Kategori mengikuti keputusan Sprint 4 (sprint-4.md BR-S4-26): izin, alpha,
// sakit. Daftar berbeda dari kategori lama di `src/lib/ai-pemetaan.ts` yang
// memakai istilah bebas; yang berlaku untuk izin praktikum adalah daftar ini.

const KATEGORI_IZIN_SERVER = ['izin', 'alpha', 'sakit'];

const PESAN_AI_SERVER = {
  kunciTidakValid: 'Layanan AI menolak kredensial, hubungi pengajar',
  kuotaHabis: 'Kuota AI habis, coba lagi nanti',
  responsTidakValid: 'Layanan AI memberi respons tidak valid',
  waktuHabis: 'Layanan AI terlalu lama menjawab, coba lagi',
  gagalJaringan: 'Tidak dapat menghubungi layanan AI',
  alasanKosong: 'Alasan izin kosong',
};

/**
 * Merapikan jawaban model menjadi kategori kanonik.
 *
 * Model kadang menjawab dengan titik, tanda kutip, atau menyebut kategorinya di
 * dalam kalimat. Semua bentuk itu diterima; jawaban di luar daftar
 * dikembalikan `undefined` supaya pemanggil melaporkan kegagalan alih-alih
 * menebak kategori.
 */
function ambilKategori(jawaban) {
  if (typeof jawaban !== 'string') return undefined;

  const rapi = jawaban
    .toLowerCase()
    .replace(/["'`*.]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!rapi) return undefined;

  // Cocok persis lebih dulu, lalu sebagai kata utuh di dalam kalimat.
  const persis = KATEGORI_IZIN_SERVER.find((kategori) => kategori === rapi);
  if (persis) return persis;

  return KATEGORI_IZIN_SERVER.find((kategori) =>
    new RegExp(`\\b${kategori}\\b`).test(rapi),
  );
}

/**
 * Status HTTP menjadi hasil yang bisa disimpan (DVN-22).
 *
 * Kegagalan AI tidak boleh menghambat pengajuan izin, jadi setiap kegagalan
 * dikembalikan sebagai data dengan `klasifikasiStatus: 'gagal'`, bukan
 * dilempar sebagai pengecualian.
 */
function petakanStatusAi(status, timeout = false) {
  if (timeout) {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: PESAN_AI_SERVER.waktuHabis,
    };
  }

  if (status === 200) {
    return { ok: true };
  }

  if (status === 401 || status === 403) {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: PESAN_AI_SERVER.kunciTidakValid,
    };
  }

  if (status === 429) {
    return {
      ok: false,
      klasifikasiStatus: 'gagal',
      pesan: PESAN_AI_SERVER.kuotaHabis,
    };
  }

  return {
    ok: false,
    klasifikasiStatus: 'gagal',
    pesan:
      status === 0
        ? PESAN_AI_SERVER.gagalJaringan
        : PESAN_AI_SERVER.responsTidakValid,
  };
}

/** Prompt sistem; satu tempat agar tidak melenceng dari daftar kategori. */
const PROMPT_SISTEM = [
  'Kamu mengklasifikasikan alasan izin praktikum.',
  `Jawab HANYA dengan satu kata dari daftar ini: ${KATEGORI_IZIN_SERVER.join(', ')}.`,
  'Tanpa penjelasan, tanpa tanda kutip, tanpa kalimat.',
].join(' ');

module.exports = {
  KATEGORI_IZIN_SERVER,
  PESAN_AI_SERVER,
  PROMPT_SISTEM,
  ambilKategori,
  petakanStatusAi,
};
