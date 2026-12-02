
import { useCallback, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';

import { LABORATORY_OPTIONS } from '@/features/maps/constants/laboratory';
import { useLaboratories } from '@/features/maps/hooks/useLaboratories';
import { useLocation } from '@/features/maps/hooks/useLocation';
import { labDariSesi } from '@/features/maps/pemilihan-lab';
import { calculateDistance } from '@/features/maps/utils/haversine';
import { db } from '@/lib/firebase';
import { catatPresensi } from '@/lib/presensi';
import { PESAN_QR, bacaPayloadQr, periksaPayloadQr } from '@/lib/qr';
import { sesiSudahSelesai } from '@/lib/sesi';
import { picuTagihanTerlambat } from '@/lib/tagihan-query';

import type { AlasanTolak as AlasanAturan } from './aturan';
import { validasiPresensi } from './aturan';
import type { AlasanIdentitas } from './identitas';
import { validasiIdentitas } from './identitas';
import type { JenisHasil } from './dialog-hasil';
import type { StatusLokasi } from './layar-pindai';
import { cariLaboratorium, keLabPresensi, petakanLab } from './lokasi';
import { usePemindaiQr } from './use-pemindai-qr';

import type { SesiFirestore } from '@/lib/sesi';

const DEPS = {
  bacaQr: bacaPayloadQr,
  periksaQr: periksaPayloadQr,
  pesanQr: PESAN_QR,
  hitungJarak: calculateDistance,
};

type DetailSesi = SesiFirestore & {
  namaKelas: string;
  lab: string;
};

function keJenisHasil(alasan: AlasanAturan | AlasanIdentitas): JenisHasil {
  switch (alasan) {
    case 'DI_LUAR_RADIUS':
      return 'di-luar-radius';
    case 'QR_TIDAK_VALID':
    case 'QR_KEDALUWARSA':
    case 'QR_SESI_TIDAK_COCOK':
      return 'qr-tidak-valid';
    case 'PRESENSI_SUDAH_ADA':
      return 'sudah-presensi';
    case 'SESI_SUDAH_BERAKHIR':
      return 'sesi-berakhir';
    default:
      return 'presensi-tidak-valid';
  }
}

export function useLayarPindai(_sesiId: string, praktikanId: string) {
  const kamera = usePemindaiQr();
  const lokasi = useLocation();
  const { laboratories } = useLaboratories();

  const [hasil, setHasil] = useState<JenisHasil | null>(null);
  const [sesi, setSesi] = useState<DetailSesi | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);

  const lab = useMemo(() => {
    if (!sesi) return null;

    const dariSesi = labDariSesi(sesi);
    const idLab = dariSesi
      ? petakanLab(dariSesi.id, LABORATORY_OPTIONS)
      : null;

    if (dariSesi && idLab) {
      return {
        id: idLab,
        nama: dariSesi.nama,
        latitude: dariSesi.latitude,
        longitude: dariSesi.longitude,
        radiusMeter: dariSesi.radiusMeters,
      };
    }

    const dokumen = cariLaboratorium(
      laboratories,
      sesi.lab,
      LABORATORY_OPTIONS,
    );

    return dokumen ? keLabPresensi(dokumen) : null;
  }, [sesi, laboratories]);

  const statusLokasi: StatusLokasi = useMemo(() => {
    if (
      lokasi.status === 'permission-denied' ||
      lokasi.status === 'gps-disabled'
    ) {
      return 'tidak-aktif';
    }

    if (lokasi.loading || !lokasi.location) {
      return 'mencari';
    }

    return lab ? 'lab-dikenal' : 'terdeteksi';
  }, [lab, lokasi.loading, lokasi.location, lokasi.status]);

  const terimaTeks = useCallback(
    async (teks: string) => {
      if (menyimpan) return;

      setSesi(null);

      // Ambil ID sesi langsung dari isi QR.
      const hasilBaca = bacaPayloadQr(teks);

      if (!hasilBaca.ok) {
        setHasil('qr-tidak-valid');
        return;
      }

      const sesiId = hasilBaca.payload.sesiId;

      setMenyimpan(true);

      try {
        // Ambil data sesi berdasarkan ID dari QR.
        const dokumenSesi = await getDoc(doc(db, 'sesi', sesiId));

        if (!dokumenSesi.exists()) {
          setHasil('presensi-tidak-valid');
          return;
        }

        const dataSesi = dokumenSesi.data();

        // Ambil data kelas untuk nama kelas, lab, dan daftar peserta.
        const dokumenKelas = await getDoc(
          doc(db, 'kelas', String(dataSesi.kelasId ?? '')),
        );

        if (!dokumenKelas.exists()) {
          setHasil('presensi-tidak-valid');
          return;
        }

        const dataKelas = dokumenKelas.data();
        const pesertaIds: string[] = Array.isArray(dataKelas.pesertaIds)
          ? dataKelas.pesertaIds
          : [];

        // Periksa apakah praktikan sudah pernah melakukan presensi.
        const dokumenPresensi = await getDoc(
          doc(db, 'sesi', sesiId, 'presensi', praktikanId),
        );

        const sudahPresensi = dokumenPresensi.exists();

        // Identitas dan keanggotaan kelas diperiksa sebelum validasi lokasi.
        const hasilIdentitas = validasiIdentitas({
          praktikanId,
          pesertaIds,
          sudahPresensi,
        });

        if (!hasilIdentitas.ok) {
          setHasil(keJenisHasil(hasilIdentitas.alasan));
          return;
        }

        const detailSesi: DetailSesi = {
          id: dokumenSesi.id,
          kelasId: String(dataSesi.kelasId ?? ''),
          asistenId: String(dataSesi.asistenId ?? ''),
          hari: String(dataSesi.hari ?? ''),
          tanggal: String(dataSesi.tanggal ?? ''),
          jamMulai: String(dataSesi.jamMulai ?? ''),
          jamSelesai: String(dataSesi.jamSelesai ?? ''),
          status: dataSesi.status ?? 'belum-dibuka',
          dibuatPada: dataSesi.dibuatPada?.toDate?.() ?? new Date(0),
          dibukaPada: dataSesi.dibukaPada?.toDate?.(),
          ditutupPada: dataSesi.ditutupPada?.toDate?.(),
          labId: dataSesi.labId,
          labNama: dataSesi.labNama,
          labLatitude: dataSesi.labLatitude,
          labLongitude: dataSesi.labLongitude,
          labRadiusMeters: dataSesi.labRadiusMeters,
          namaKelas: String(dataKelas.nama ?? ''),
          lab: String(dataSesi.labNama ?? dataKelas.lab ?? ''),
        };

        setSesi(detailSesi);

        const dariSesi = labDariSesi(detailSesi);
        const idLab = dariSesi
          ? petakanLab(dariSesi.id, LABORATORY_OPTIONS)
          : null;

        const labSesi =
          dariSesi && idLab
            ? {
                id: idLab,
                nama: dariSesi.nama,
                latitude: dariSesi.latitude,
                longitude: dariSesi.longitude,
                radiusMeter: dariSesi.radiusMeters,
              }
            : (() => {
                const dokumen = cariLaboratorium(
                  laboratories,
                  detailSesi.lab,
                  LABORATORY_OPTIONS,
                );

                return dokumen ? keLabPresensi(dokumen) : null;
              })();

        const hasilValidasi = validasiPresensi(
          {
            payloadTeks: teks,
            statusSesi: detailSesi.status,
            sesiBerakhir: sesiSudahSelesai(detailSesi),
            lab: labSesi,
            lokasi: lokasi.location
              ? {
                  latitude: lokasi.location.latitude,
                  longitude: lokasi.location.longitude,
                }
              : null,
          },
          DEPS,
        );

        if (!hasilValidasi.ok) {
          setHasil(keJenisHasil(hasilValidasi.alasan));
          return;
        }

        const dicatat = await catatPresensi({
          db,
          sesiId,
          praktikanId,
          bukti: {
            labId: hasilValidasi.lab.id,
            jarakMeter: hasilValidasi.jarakMeter,
            qrExp: hasilValidasi.qrExp,
          },
        });

        if (dicatat.ok) {
          // Presensi sudah tersimpan; kegagalan membuat tagihan tidak boleh
          // membatalkannya, jadi hasil panggilan ini tidak dipakai di layar.
          void picuTagihanTerlambat({ sesiId, praktikanId });
          setHasil('berhasil');
        } else {
          setHasil('gagal-simpan');
        }
      } catch {
        setHasil('gagal-simpan');
      } finally {
        setMenyimpan(false);
      }
    },
    [lokasi.location, menyimpan, praktikanId, laboratories],
  );

  const onTerdeteksi = useCallback(
    (teks: string) => {
      kamera.terimaTeks(teks, terimaTeks);
    },
    [kamera, terimaTeks],
  );

  const tutupHasil = useCallback(() => {
    setHasil(null);
    kamera.bukaKunci();
  }, [kamera]);

  return {
    izinKamera: kamera.izinDiberikan,
    memuatIzinKamera: kamera.memuatIzin,
    bisaMintaKamera: kamera.bisaDimintaLagi,
    onMintaKamera: kamera.mintaAkses,
    senter: kamera.senter,
    onPutarSenter: kamera.putarSenter,
    zoom: kamera.zoom,
    onTambahZoom: kamera.tambahZoom,
    onKurangiZoom: kamera.kurangiZoom,
    terkunci: kamera.terkunci,
    onTerdeteksi,

    statusLokasi,
    izinLokasi: lokasi.permissionGranted,
    bisaMintaLokasi: lokasi.status !== 'permission-denied',
    onMintaLokasi: lokasi.retry,
    namaLabTerdeteksi: lab?.nama,
    koordinatTerdeteksi: lokasi.location
      ? {
          latitude: lokasi.location.latitude,
          longitude: lokasi.location.longitude,
        }
      : undefined,

    sesi: sesi
      ? {
          namaKelas: sesi.namaKelas,
          lab: sesi.lab,
          hari: sesi.hari,
          tanggal: sesi.tanggal,
          jamMulai: sesi.jamMulai,
          jamSelesai: sesi.jamSelesai,
          status: sesi.status,
        }
      : null,

    hasil,
    onAksiHasil: tutupHasil,
    onTutupHasil: tutupHasil,
    menyimpan,
  };
}
