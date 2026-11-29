// Pemeriksaan otomatis perhitungan keterlambatan (DVN-01).
//
// Jalankan: node src/lib/denda-logic.assert.mjs
//
// Hanya fungsi murni, tanpa React dan tanpa Firebase.

import {
  PESAN_DENDA,
  hitungKeterlambatan,
} from './denda.ts';

let jumlah = 0;

function pastikan(kondisi, pesan) {
  jumlah += 1;
  if (!kondisi) throw new Error(`GAGAL: ${pesan}`);
}

const batas = new Date('2026-11-30T13:00:00+07:00');
const menit = (n) => new Date(batas.getTime() + n * 60_000);

// Presensi lebih awal = tidak terlambat.
let hasil = hitungKeterlambatan(menit(-5), batas, 10);
pastikan(hasil.ok, 'presensi lebih awal harus valid');
pastikan(!hasil.terlambat, 'presensi lebih awal tidak boleh terlambat');
pastikan(hasil.menitKenaDenda === 0, 'presensi lebih awal tanpa denda');

// Tepat di batas = tidak terlambat.
hasil = hitungKeterlambatan(menit(0), batas, 0);
pastikan(hasil.ok && !hasil.terlambat, 'tepat waktu tanpa grace tidak terlambat');

// Di dalam grace period = tidak terlambat, tapi selisih tercatat.
hasil = hitungKeterlambatan(menit(10), batas, 10);
pastikan(hasil.ok && !hasil.terlambat, 'tepat di batas grace tidak terlambat');
pastikan(hasil.menitTerlambat === 10, 'selisih penuh tetap tercatat');
pastikan(hasil.menitKenaDenda === 0, 'di dalam grace tidak kena denda');

// Lewat satu menit dari grace = terlambat.
hasil = hitungKeterlambatan(menit(11), batas, 10);
pastikan(hasil.ok && hasil.terlambat, 'lewat grace harus terlambat');
pastikan(hasil.menitKenaDenda === 1, 'denda dihitung dari kelebihan grace');
pastikan(hasil.menitTerlambat === 11, 'selisih penuh 11 menit');

// Grace 0 = keterlambatan apa pun langsung kena denda.
hasil = hitungKeterlambatan(menit(1), batas, 0);
pastikan(hasil.ok && hasil.terlambat, 'grace 0 harus langsung terlambat');
pastikan(hasil.menitKenaDenda === 1, 'grace 0 tidak mengurangi denda');

// Detik di bawah satu menit tidak dibulatkan menjadi keterlambatan.
hasil = hitungKeterlambatan(new Date(batas.getTime() + 30_000), batas, 0);
pastikan(hasil.ok && !hasil.terlambat, 'di bawah satu menit belum terlambat');

// Input tidak valid ditolak.
pastikan(
  !hitungKeterlambatan(new Date('bukan-tanggal'), batas, 0).ok,
  'waktu presensi tidak valid harus ditolak',
);
pastikan(
  !hitungKeterlambatan(batas, new Date(NaN), 0).ok,
  'batas waktu tidak valid harus ditolak',
);
pastikan(!hitungKeterlambatan(menit(5), batas, -1).ok, 'grace negatif ditolak');
pastikan(
  !hitungKeterlambatan(menit(5), batas, Number.NaN).ok,
  'grace bukan angka ditolak',
);
pastikan(
  hitungKeterlambatan(menit(5), batas, -1).pesan === PESAN_DENDA.graceTidakValid,
  'pesan grace tidak valid sesuai',
);

// Membandingkan dua zona waktu pada instan yang sama tetap benar.
const batasUTC = new Date('2026-11-30T06:00:00Z');
hasil = hitungKeterlambatan(new Date('2026-11-30T06:20:00Z'), batasUTC, 10);
pastikan(hasil.ok && hasil.menitTerlambat === 20, 'zona waktu tidak menggeser hitungan');
pastikan(hasil.menitKenaDenda === 10, 'zona waktu tidak menggeser denda');

console.log(`OK ${jumlah} pemeriksaan denda`);
