
import { Text, View } from 'react-native';

import { AppButton, StatusBadge } from '@/components/ui';
import { useWaktuSekarang } from '@/hooks/use-waktu-sekarang';
import { validasiWaktuBukaSesi, validasiWaktuTutupSesi } from '@/lib/sesi';

import { tanggalPanjang } from './format-edit-sesi';
import type { SesiAsisten } from './use-sesi-asisten';

type KartuSesiProps = {
  sesi: SesiAsisten;
  lab: string;
  memproses: boolean;
  onBuka: () => void;
  onTutup: () => void;
};

const BADGE: Record<
  SesiAsisten['status'],
  { label: string; tone: 'warning' | 'neutral' }
> = {
  dibuka: { label: 'Dibuka', tone: 'warning' },
  'belum-dibuka': { label: 'Belum dibuka', tone: 'neutral' },
  ditutup: { label: 'Ditutup', tone: 'neutral' },
};

export function KartuSesi({
  sesi,
  lab,
  memproses,
  onBuka,
  onTutup,
}: KartuSesiProps) {
  const sekarang = useWaktuSekarang();
  const badge = BADGE[sesi.status];
  const validasiBuka = validasiWaktuBukaSesi(sesi, sekarang);
  const validasiTutup = validasiWaktuTutupSesi(sesi, sekarang);

  return (
    <View className="rounded-lg bg-background p-three">
      <View className="flex-row items-start justify-between gap-two">
        <Text className="flex-1 text-body font-semibold text-text">
          {tanggalPanjang(sesi.tanggal)}
        </Text>

        <StatusBadge label={badge.label} tone={badge.tone} />
      </View>

      <Text className="mt-one text-small text-textSecondary">
        {sesi.namaKelas} · {sesi.jamMulai}–{sesi.jamSelesai}
      </Text>

      <Text className="mt-one text-small text-textSecondary">
        Laboratorium: {lab}
      </Text>

      {sesi.status === 'belum-dibuka' ? (
        <View className="mt-three">
          <AppButton
            accessibilityLabel={`Buka sesi ${sesi.namaKelas}`}
            fullWidth
            disabled={memproses || !validasiBuka.ok}
            label={memproses ? 'Memproses...' : 'Buka Sesi'}
            onPress={onBuka}
          />

          {!validasiBuka.ok ? (
            <Text className="mt-two text-small text-textSecondary">
              {validasiBuka.pesan}
            </Text>
          ) : null}
        </View>
      ) : null}

      {sesi.status === 'dibuka' ? (
        <View className="mt-three">
          <AppButton
            accessibilityLabel={`Tutup sesi ${sesi.namaKelas}`}
            fullWidth
            disabled={memproses || !validasiTutup.ok}
            label={memproses ? 'Memproses...' : 'Tutup Sesi'}
            onPress={onTutup}
            variant="danger"
          />

          {!validasiTutup.ok ? (
            <Text className="mt-two text-small text-textSecondary">
              {validasiTutup.pesan}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
