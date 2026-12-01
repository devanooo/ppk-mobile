
import { Text, View } from 'react-native';

import { AppButton, Card } from '@/components/ui';
import { formatTanggal } from '@/features/praktikan/format-sesi';
import type { SesiPraktikan } from '@/lib/izin-sesi';
import type { Izin } from '@/features/izin/types';

import { BadgeKlasifikasiAi, BadgeStatusIzin } from './badge-status-izin';
import { formatWaktuIzin, labelKategoriPengajuan } from './format-izin';

type KartuIzinProps = {
  izin: Izin;
  namaPraktikan?: string;
  sesi?: SesiPraktikan;
  onPress?: () => void;
  onKlasifikasiUlang?: () => void;
  sedangKlasifikasi?: boolean;
};

export function KartuIzin({
  izin,
  namaPraktikan,
  sesi,
  onPress,
  onKlasifikasiUlang,
  sedangKlasifikasi = false,
}: KartuIzinProps) {
  const judul = namaPraktikan ?? sesi?.namaKelas ?? 'Pengajuan izin';
  const waktuKirim = formatWaktuIzin(izin.dibuatPada);
  const waktuPutus = formatWaktuIzin(izin.diputuskanPada);

  const bisaKlasifikasiUlang =
    Boolean(onKlasifikasiUlang) &&
    izin.klasifikasiStatus !== 'selesai' &&
    izin.status === 'menunggu';

  const tampilkanSaranAi =
    Boolean(izin.kategoriAi?.trim()) || izin.klasifikasiStatus === 'gagal';

  const isi = (
    <>
      <View className="flex-row items-start justify-between gap-two">
        <View className="flex-1">
          <Text className="text-subtitle font-semibold text-primary">
            {judul}
          </Text>
          {sesi ? (
            <Text className="mt-one text-small text-textSecondary">
              {sesi.hari}, {formatTanggal(sesi.tanggal)} · {sesi.jamMulai}–{sesi.jamSelesai}
            </Text>
          ) : null}
        </View>
        <BadgeStatusIzin className="shrink-0" status={izin.status} />
      </View>

      <Text className="mt-three text-caption font-semibold text-textSecondary">
        Kategori
      </Text>
      <Text className="mt-one text-small font-medium text-primary">
        {labelKategoriPengajuan(izin.kategori)}
      </Text>

      <Text className="mt-three text-caption font-semibold text-textSecondary">
        Alasan
      </Text>
      <Text className="mt-one text-body text-primary">{izin.alasan}</Text>

      {waktuKirim ? (
        <Text className="mt-two text-small text-textSecondary">
          Diajukan pukul {waktuKirim}
        </Text>
      ) : null}

      {tampilkanSaranAi ? (
        <BadgeKlasifikasiAi
          className="mt-three"
          kategori={izin.kategoriAi}
          status={izin.klasifikasiStatus}
        />
      ) : null}

      {bisaKlasifikasiUlang ? (
        <AppButton
          className="mt-three"
          disabled={sedangKlasifikasi}
          label={sedangKlasifikasi ? 'Mengklasifikasi...' : 'Klasifikasi ulang'}
          onPress={onKlasifikasiUlang as () => void}
          variant="secondary"
        />
      ) : null}

      {waktuPutus ? (
        <Text className="mt-three border-t border-border pt-three text-small text-textSecondary">
          Diputuskan pukul {waktuPutus}
          {izin.diputuskanOleh ? ' oleh asisten pengampu' : ''}
        </Text>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Card accessibilityLabel={`Buka pengajuan izin ${judul}`} onPress={onPress}>
        {isi}
      </Card>
    );
  }

  return <Card>{isi}</Card>;
}
