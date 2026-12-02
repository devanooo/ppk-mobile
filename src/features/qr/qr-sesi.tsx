import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppButton } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { buatPayloadQr, encodePayloadQr } from '@/lib/qr';

type QrSesiProps = {
  sesiId: string;
  /**
   * Waktu dasar masa berlaku QR: waktu sesi dibuka, atau waktu perpanjangan
   * setelah QR kedaluwarsa. Dihitung dari sini supaya hide/show tidak
   * mengulang hitungan dari awal.
   */
  mulaiPada?: Date;
  /**
   * Memulai masa berlaku baru setelah QR kedaluwarsa. Pemanggil menyimpan
   * waktu baru di luar komponen ini agar hide/show tidak mengulang hitungan.
   */
  onPerpanjang?: () => void;
  /** Nama sesi untuk keterangan di bawah QR. */
  namaSesi?: string;
  className?: string;
};

/**
 * Menampilkan QR sesi beserta masa berlakunya. Masa berlaku dihitung dari
 * `mulaiPada`, bukan dari saat komponen dipasang, sehingga menyembunyikan QR
 * tidak memperpanjangnya. Setelah kedaluwarsa, asisten dapat memulai masa
 * berlaku baru lewat `onPerpanjang`.
 *
 * Warna QR sengaja memakai hitam dan putih absolut dari palet terang, bukan
 * token tema, karena pemindai membutuhkan kontras penuh dan tidak membaca QR
 * dengan modul terang di atas latar gelap.
 */
export function QrSesi({
  sesiId,
  mulaiPada,
  onPerpanjang,
  namaSesi,
  className = '',
}: QrSesiProps) {
  const [cadangan] = useState(() => Date.now());
  const dibuatPada = mulaiPada?.getTime() ?? cadangan;

  const payload = useMemo(
    () => buatPayloadQr({ sesiId, sekarang: new Date(dibuatPada) }),
    [sesiId, dibuatPada],
  );
  const teks = useMemo(() => encodePayloadQr(payload), [payload]);

  const [sekarang, setSekarang] = useState(() => Date.now());

  useEffect(() => {
    const pencatat = setInterval(() => setSekarang(Date.now()), 1000);

    return () => clearInterval(pencatat);
  }, []);

  const sisaDetik = Math.max(
    0,
    Math.round((Date.parse(payload.exp) - sekarang) / 1000),
  );

  const kedaluwarsa = sisaDetik <= 0;
  const menit = Math.floor(sisaDetik / 60);
  const detik = sisaDetik % 60;

  return (
    <View className={`items-center gap-three ${className}`}>
      <View className="rounded-lg bg-backgroundElement p-three">
        <QRCode
          backgroundColor={Colors.light.backgroundElement}
          color={Colors.light.text}
          ecl="M"
          size={216}
          value={teks}
        />
      </View>

      <Text className="text-center text-small text-textSecondary">
        {namaSesi ? `${namaSesi}. ` : ''}
        {kedaluwarsa
          ? 'QR sudah kedaluwarsa.'
          : `Berlaku ${menit} menit ${detik} detik lagi.`}
      </Text>

      {kedaluwarsa && onPerpanjang ? (
        <AppButton
          label="Buat QR baru"
          onPress={onPerpanjang}
          variant="secondary"
        />
      ) : null}
    </View>
  );
}

export type { QrSesiProps };
