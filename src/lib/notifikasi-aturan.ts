// Kontrak event notifikasi sisi klien (DVN-14, DVN-15, DVN-16).
//
// Modul murni supaya bisa diperiksa `node src/lib/notifikasi-logic.assert.mjs`.
// Klien jaringan ada di `notifikasi.ts`.
//
// Tipe tagihan dan pembayaran memakai `tagihanId`; server membaca sesi dan kelas
// dari dokumen tagihan, jadi klien tidak bisa mengarahkan notifikasi ke orang
// lain.

export const TIPE_EVENT_NOTIFIKASI = [
  'sesi-dibuka',
  'jadwal-berubah',
  'izin-diajukan',
  'izin-disetujui',
  'izin-ditolak',
  'tagihan-baru',
  'pembayaran-berhasil',
  'pembayaran-gagal',
] as const;

export type TipeEventNotifikasi = (typeof TIPE_EVENT_NOTIFIKASI)[number];

const TIPE_PAKAI_TAGIHAN = new Set<TipeEventNotifikasi>([
  'tagihan-baru',
  'pembayaran-berhasil',
  'pembayaran-gagal',
]);

export function butuhTagihan(tipe: string): boolean {
  return TIPE_PAKAI_TAGIHAN.has(tipe as TipeEventNotifikasi);
}

export type EventNotifikasi = {
  tipe: string;
  sesiId?: string;
  praktikanId?: string;
  tagihanId?: string;
};

export type HasilSahkanEvent = { ok: true } | { ok: false; pesan: string };

export const PESAN_EVENT = {
  tipeTidakDikenal: 'Jenis notifikasi tidak dikenal',
  tagihanKosong: 'Notifikasi tagihan butuh identitas tagihan',
  sesiKosong: 'Notifikasi sesi butuh identitas sesi',
} as const;

/**
 * Memeriksa event sebelum dikirim. Mencegah request yang pasti ditolak server,
 * sehingga layar tidak menampilkan kegagalan yang tidak perlu.
 */
export function sahkanEvent(event: EventNotifikasi | undefined): HasilSahkanEvent {
  if (!event || typeof event !== 'object') {
    return { ok: false, pesan: PESAN_EVENT.tipeTidakDikenal };
  }

  if (!TIPE_EVENT_NOTIFIKASI.includes(event.tipe as TipeEventNotifikasi)) {
    return { ok: false, pesan: PESAN_EVENT.tipeTidakDikenal };
  }

  if (butuhTagihan(event.tipe)) {
    if (typeof event.tagihanId !== 'string' || !event.tagihanId) {
      return { ok: false, pesan: PESAN_EVENT.tagihanKosong };
    }

    return { ok: true };
  }

  if (typeof event.sesiId !== 'string' || !event.sesiId) {
    return { ok: false, pesan: PESAN_EVENT.sesiKosong };
  }

  return { ok: true };
}
