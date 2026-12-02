
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  AppButton,
  Banner,
  BottomSheet,
  Card,
  EmptyState,
  HomeButton,
  Screen,
  StatusBadge,
} from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { MenuProfilAsisten } from '@/features/asisten/menu-profil-asisten';
import { useSesiAsisten } from '@/features/asisten/use-sesi-asisten';
import { QrSesi } from '@/features/qr/qr-sesi';
import { useWaktuSekarang } from '@/hooks/use-waktu-sekarang';
import { db } from '@/lib/firebase';
import { kirimEventNotifikasi } from '@/lib/notifikasi';
import {
  dengarkanPresensiSesi,
  type PresensiDetail,
} from '@/lib/presensi';
import {
  bukaSesi,
  tutupSesi,
  validasiWaktuBukaSesi,
  validasiWaktuTutupSesi,
} from '@/lib/sesi';
import { useSession } from '@/store/session-store';

type AksiSesi = 'buka' | 'tutup';
type StatusPresensi = 'memuat' | 'siap' | 'gagal';

export default function DetailSesiAsistenScreen() {
  const { id, from } = useLocalSearchParams<{
    id: string;
    from?: string;
  }>();

  const sesiId = Array.isArray(id) ? id[0] : id;
  const { user } = useSession();
  const sekarang = useWaktuSekarang();

  const hasilSesi = useSesiAsisten(
    db,
    user?.peran === 'asprak' ? user.id : undefined,
  );

  const sesi = hasilSesi.sesi.find(
    (item) => item.id === sesiId,
  );

  const [aksiDipilih, setAksiDipilih] =
    useState<AksiSesi | null>(null);

  const [pesan, setPesan] = useState('');
  const [jenisPesan, setJenisPesan] =
    useState<'sukses' | 'gagal'>('sukses');

  const [daftarPresensi, setDaftarPresensi] =
    useState<PresensiDetail[]>([]);

  const [statusPresensi, setStatusPresensi] =
    useState<StatusPresensi>('memuat');

  const [pesanPresensi, setPesanPresensi] = useState('');
  const [sesiPresensiId, setSesiPresensiId] = useState('');
  const [qrTerbuka, setQrTerbuka] = useState(false);

  const [qrDiperpanjang, setQrDiperpanjang] = useState<{
    sesiId: string;
    pada: Date;
  } | null>(null);

  useEffect(() => {
    if (!sesiId || !sesi) return;

    let aktif = true;

    const berhenti = dengarkanPresensiSesi(
      db,
      sesi.id,
      (hasil) => {
        if (!aktif) return;

        setSesiPresensiId(sesi.id);

        if (hasil.ok) {
          setDaftarPresensi(hasil.data);
          setStatusPresensi('siap');
          setPesanPresensi('');
        } else {
          setStatusPresensi('gagal');
          setPesanPresensi(hasil.pesan);
        }
      },
    );

    return () => {
      aktif = false;
      berhenti();
    };
  }, [sesiId, sesi]);

  const presensiSedangDimuat =
    sesiPresensiId !== sesi?.id ||
    statusPresensi === 'memuat';

  const daftarHadir = daftarPresensi.filter(
    (item) => item.statusKehadiran !== 'excused-absence',
  );

  const daftarIzin = daftarPresensi.filter(
    (item) => item.statusKehadiran === 'excused-absence',
  );

  function kembali() {
    if (from === 'rekap') {
      router.replace('/(asisten)/rekap');
      return;
    }

    router.replace('/(asisten)/jadwal');
  }

  async function konfirmasiAksi() {
    if (!sesi || !user || !aksiDipilih) return;

    const hasil =
      aksiDipilih === 'buka'
        ? await bukaSesi({
            db,
            sesiId: sesi.id,
            asistenId: user.id,
          })
        : await tutupSesi({
            db,
            sesiId: sesi.id,
            asistenId: user.id,
          });

    setPesan(hasil.pesan);
    setJenisPesan(hasil.ok ? 'sukses' : 'gagal');
    setAksiDipilih(null);

    if (hasil.ok && aksiDipilih === 'buka') {
      void kirimEventNotifikasi({ tipe: 'sesi-dibuka', sesiId: sesi.id });
    }
  }

  if (!user || user.peran !== 'asprak') {
    return (
      <HalamanKosong
        judul="Akun asisten belum aktif"
        deskripsi="Gunakan akun asisten untuk melihat detail sesi."
        kembali={kembali}
      />
    );
  }

  if (hasilSesi.status === 'memuat') {
    return (
      <HalamanKosong
        judul="Memuat detail sesi"
        deskripsi="Sedang mengambil data sesi dari Firebase."
        kembali={kembali}
      />
    );
  }

  if (hasilSesi.status === 'gagal') {
    return (
      <HalamanKosong
        judul="Detail sesi gagal dimuat"
        deskripsi={
          hasilSesi.pesanGalat ??
          'Terjadi kesalahan saat mengambil sesi.'
        }
        kembali={kembali}
      />
    );
  }

  if (!sesi) {
    return (
      <HalamanKosong
        judul="Sesi tidak ditemukan"
        deskripsi="Sesi ini tidak tersedia untuk akun asistenmu."
        kembali={kembali}
      />
    );
  }

  const validasiBuka = validasiWaktuBukaSesi(sesi, sekarang);
  const validasiTutup = validasiWaktuTutupSesi(sesi, sekarang);

  return (
    <Screen padded={false}>
      <View
        className="w-full flex-1 self-center"
        style={{ maxWidth: MaxContentWidth }}
      >
        <View className="flex-row items-center justify-between gap-two px-three pt-two">
          <HomeButton onPress={kembali} />
          <MenuProfilAsisten />
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="pb-five"
          showsVerticalScrollIndicator={false}
        >
          <View className="px-three pt-three">
            <Text
              accessibilityRole="header"
              className="text-title font-semibold text-text"
            >
              {sesi.namaKelas}
            </Text>

            <StatusBadge
              className="mt-two"
              status={sesi.status}
            />
          </View>

          {pesan ? (
            <View className="px-three pt-three">
              <Banner
                jenis={jenisPesan}
                pesan={pesan}
                onTutup={() => setPesan('')}
              />
            </View>
          ) : null}

          <View className="px-three">
            <Card className="mt-four">
              <BarisInfo
                label="Jadwal"
                nilai={formatTanggal(sesi.hari, sesi.tanggal)}
              />

              <BarisInfo
                garis
                label="Waktu"
                nilai={`${sesi.jamMulai} - ${sesi.jamSelesai}`}
              />

              <BarisInfo
                garis
                label="Kelas"
                nilai={sesi.namaKelas}
              />

              <BarisInfo
                garis
                label="Lab"
                nilai={sesi.lab}
              />

              <BarisInfo
                garis
                label="Sesi dibuka"
                nilai={
                  sesi.dibukaPada
                    ? `Pukul ${formatWaktu(sesi.dibukaPada)}`
                    : 'Belum dibuka'
                }
              />

              <BarisInfo
                garis
                label="Sesi ditutup"
                nilai={
                  sesi.ditutupPada
                    ? `Pukul ${formatWaktu(sesi.ditutupPada)}`
                    : 'Belum ditutup'
                }
              />
            </Card>
          </View>

          <View className="gap-two px-three pt-four">
            {sesi.status === 'belum-dibuka' ? (
              <>
                <AppButton
                  disabled={!validasiBuka.ok}
                  label="Buka Sesi"
                  onPress={() => {
                    setPesan('');
                    setAksiDipilih('buka');
                  }}
                />

                {!validasiBuka.ok ? (
                  <Text className="text-small text-textSecondary">
                    {validasiBuka.pesan}
                  </Text>
                ) : null}
              </>
            ) : sesi.status === 'dibuka' ? (
              <>
                <AppButton
                  label={qrTerbuka ? 'Sembunyikan QR' : 'Tampilkan QR Presensi'}
                  onPress={() => setQrTerbuka((terbuka) => !terbuka)}
                />

                <AppButton
                  disabled={!validasiTutup.ok}
                  label="Tutup Sesi"
                  variant="danger"
                  onPress={() => {
                    setPesan('');
                    setAksiDipilih('tutup');
                  }}
                />

                {!validasiTutup.ok ? (
                  <Text className="text-small text-textSecondary">
                    {validasiTutup.pesan}
                  </Text>
                ) : null}
              </>
            ) : (
              <Text className="text-small text-textSecondary">
                Sesi sudah ditutup. Aksi buka dan tutup tidak tersedia.
              </Text>
            )}
          </View>

          {qrTerbuka && sesi.status === 'dibuka' ? (
            <View className="px-three pt-four">
              <Card>
                <QrSesi
                  mulaiPada={
                    qrDiperpanjang && qrDiperpanjang.sesiId === sesi.id
                      ? qrDiperpanjang.pada
                      : sesi.dibukaPada
                  }
                  namaSesi={sesi.namaKelas}
                  onPerpanjang={() =>
                    setQrDiperpanjang({
                      sesiId: sesi.id,
                      pada: new Date(),
                    })
                  }
                  sesiId={sesi.id}
                />
              </Card>
            </View>
          ) : null}

          <View className="px-three pt-four">
            <Text className="text-subtitle font-semibold text-text">
              Rekap Kehadiran
            </Text>

            <Text className="mt-one text-small text-textSecondary">
              Ringkasan kehadiran dan izin praktikan.
            </Text>

            <Card className="mt-two">
              <BarisInfo
                label="Peserta hadir"
                nilai={
                  presensiSedangDimuat
                    ? '-'
                    : `${daftarHadir.length} / ${sesi.pesertaIds.length}`
                }
              />

              <BarisInfo
                garis
                label="Peserta izin"
                nilai={
                  presensiSedangDimuat
                    ? '-'
                    : `${daftarIzin.length}`
                }
              />
            </Card>
          </View>

          <View className="gap-two px-three pt-four">
            <Text className="text-subtitle font-semibold text-text">
              Daftar Peserta Hadir
            </Text>

            {presensiSedangDimuat ? (
              <Card>
                <EmptyState
                  judul="Memuat presensi"
                  deskripsi="Sedang mengambil data kehadiran praktikan."
                />
              </Card>
            ) : statusPresensi === 'gagal' ? (
              <Card>
                <EmptyState
                  judul="Presensi gagal dimuat"
                  deskripsi={
                    pesanPresensi ||
                    'Terjadi kesalahan saat mengambil presensi.'
                  }
                />
              </Card>
            ) : daftarHadir.length === 0 ? (
              <Card>
                <EmptyState
                  judul="Belum ada peserta hadir"
                  deskripsi="Peserta yang sudah melakukan presensi akan muncul di sini."
                />
              </Card>
            ) : (
              daftarHadir.map((item) => (
                <Card key={`${sesi.id}-${item.praktikanId}`}>
                  <Text className="text-body font-semibold text-text">
                    {item.nama}
                  </Text>

                  <Text className="mt-one text-small text-textSecondary">
                    {item.nomorInduk}
                  </Text>

                  <View className="mt-two border-t border-border pt-two">
                    <Text className="text-small text-textSecondary">
                      Waktu presensi
                    </Text>

                    <Text className="mt-one text-body text-text">
                      {formatWaktu(item.waktu)}
                    </Text>
                  </View>
                </Card>
              ))
            )}
          </View>

          {daftarIzin.length > 0 && !presensiSedangDimuat ? (
            <View className="gap-two px-three pt-four">
              <Text className="text-subtitle font-semibold text-text">
                Daftar Peserta Izin
              </Text>

              {daftarIzin.map((item) => (
                <Card key={`${sesi.id}-${item.praktikanId}-izin`}>
                  <View className="flex-row items-center justify-between gap-two">
                    <View className="flex-1">
                      <Text className="text-body font-semibold text-text">
                        {item.nama}
                      </Text>

                      <Text className="mt-one text-small text-textSecondary">
                        {item.nomorInduk}
                      </Text>
                    </View>

                    <StatusBadge
                      label="Izin"
                      tone="neutral"
                    />
                  </View>

                  <Text className="mt-two text-small text-textSecondary">
                    Izin disetujui dan tidak dihitung sebagai kehadiran.
                  </Text>
                </Card>
              ))}
            </View>
          ) : null}
        </ScrollView>

        <BottomSheet
          visible={aksiDipilih !== null}
          onClose={() => setAksiDipilih(null)}
          judul={
            aksiDipilih === 'buka'
              ? 'Buka sesi praktikum?'
              : 'Tutup sesi praktikum?'
          }
          deskripsi={
            aksiDipilih === 'buka'
              ? 'Peserta dapat mulai melakukan presensi setelah sesi dibuka.'
              : 'Pastikan sesi praktikum sudah selesai sebelum menutupnya.'
          }
          labelKonfirmasi={
            aksiDipilih === 'buka'
              ? 'Ya, Buka Sesi'
              : 'Ya, Tutup Sesi'
          }
          onKonfirmasi={() => {
            void konfirmasiAksi();
          }}
          bahaya={aksiDipilih === 'tutup'}
        />
      </View>
    </Screen>
  );
}

function HalamanKosong({
  judul,
  deskripsi,
  kembali,
}: {
  judul: string;
  deskripsi: string;
  kembali: () => void;
}) {
  return (
    <Screen>
      <View
        className="w-full flex-1 self-center justify-center px-three"
        style={{ maxWidth: MaxContentWidth }}
      >
        <Card>
          <EmptyState
            judul={judul}
            deskripsi={deskripsi}
          />

          <AppButton
            className="mt-three"
            label="Kembali"
            variant="secondary"
            onPress={kembali}
          />
        </Card>
      </View>
    </Screen>
  );
}

function BarisInfo({
  label,
  nilai,
  garis = false,
}: {
  label: string;
  nilai: string;
  garis?: boolean;
}) {
  return (
    <View
      className={
        garis
          ? 'flex-row items-start justify-between gap-three border-t border-border py-two'
          : 'flex-row items-start justify-between gap-three py-two'
      }
    >
      <Text className="text-small text-textSecondary">
        {label}
      </Text>

      <Text className="flex-1 text-right text-body text-text">
        {nilai}
      </Text>
    </View>
  );
}

function formatTanggal(hari: string, tanggal: string): string {
  const [tahun, bulan, tanggalHari] = tanggal.split('-').map(Number);

  const tanggalObj = new Date(
    tahun,
    bulan - 1,
    tanggalHari,
  );

  const tanggalFormat = tanggalObj.toLocaleDateString(
    'id-ID',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    },
  );

  return `${hari}, ${tanggalFormat}`;
}

function formatWaktu(date: Date): string {
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
