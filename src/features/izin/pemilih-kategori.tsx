import { Pressable, Text, View } from 'react-native';

import type { KategoriPengajuan } from './types';

const OPSI: {
  nilai: KategoriPengajuan;
  label: string;
  deskripsi: string;
}[] = [
  {
    nilai: 'izin',
    label: 'Izin',
    deskripsi: 'Kegiatan atau keperluan yang sudah direncanakan.',
  },
  {
    nilai: 'sakit',
    label: 'Sakit',
    deskripsi: 'Tidak hadir karena kondisi sakit.',
  },
  {
    nilai: 'alpha',
    label: 'Alpha',
    deskripsi: 'Tidak hadir tanpa keterangan sebelumnya.',
  },
];

const DESKRIPSI = new Map(OPSI.map((opsi) => [opsi.nilai, opsi.deskripsi]));

export function PemilihKategori({
  nilai,
  onPilih,
}: {
  nilai: KategoriPengajuan;
  onPilih: (nilai: KategoriPengajuan) => void;
}) {
  return (
    <View accessibilityRole="radiogroup">
      <Text className="mb-two text-caption text-textSecondary">
        Kategori pengajuan
      </Text>

      <View className="flex-row gap-two">
        {OPSI.map((opsi) => {
          const terpilih = opsi.nilai === nilai;

          return (
            <Pressable
              key={opsi.nilai}
              accessibilityHint={opsi.deskripsi}
              accessibilityLabel={opsi.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: terpilih }}
              onPress={() => onPilih(opsi.nilai)}
              className={`min-h-touch flex-1 items-center justify-center rounded-md border px-two py-two active:opacity-60 ${
                terpilih
                  ? 'border-primary bg-primary'
                  : 'border-border bg-backgroundElement'
              }`}
            >
              <Text
                className={`text-small font-semibold ${
                  terpilih ? 'text-primaryText' : 'text-text'
                }`}
              >
                {opsi.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mt-two text-caption text-textSecondary">
        {DESKRIPSI.get(nilai) ?? ''}
      </Text>
    </View>
  );
}
