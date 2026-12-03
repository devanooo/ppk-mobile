import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { SearchBar } from '@/components/ui';
import { gayaBayangan } from '@/components/ui/shadow-style';
import { type Laboratorium } from '@/lib/laboratorium';

type PilihLabDropdownProps = {
  daftarLab: Laboratorium[];
  nilai: string;
  onPilih: (labId: string) => void;
  accessibilityLabel?: string;
  dalamModal?: boolean;
  disabled?: boolean;
};

/**
 * Pemilih lab fisik utama dengan kolom pencarian dan daftar scrollable
 * agar tetap ringkas saat jumlah ruang lab banyak.
 */
export function PilihLabDropdown({
  daftarLab,
  nilai,
  onPilih,
  accessibilityLabel = 'Pilih lab fisik utama',
  dalamModal = false,
  disabled = false,
}: PilihLabDropdownProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [kataKunci, setKataKunci] = useState('');

  const terpilih = daftarLab.find((lab) => lab.id === nilai);

  const labTerfilter = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();
    if (!cari) return daftarLab;

    return daftarLab.filter(
      (lab) =>
        lab.name.toLowerCase().includes(cari) ||
        lab.code.toLowerCase().includes(cari) ||
        lab.building.toLowerCase().includes(cari),
    );
  }, [daftarLab, kataKunci]);

  function tutup() {
    setTerbuka(false);
    setKataKunci('');
  }

  function pilih(labId: string) {
    onPilih(labId);
    tutup();
  }

  const daftarIsi = (
    <>
      <SearchBar
        accessibilityLabel="Cari lab fisik"
        nilai={kataKunci}
        onUbah={setKataKunci}
        placeholder="Cari nama, kode, atau gedung"
      />

      <ScrollView
        className={dalamModal ? 'max-h-48' : 'max-h-64'}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {labTerfilter.length === 0 ? (
          <View className="items-center py-four">
            <Text className="text-small text-textSecondary">
              Lab fisik tidak ditemukan.
            </Text>
          </View>
        ) : (
          <View className="gap-one">
            {labTerfilter.map((lab) => {
              const aktif = lab.id === nilai;
              return (
                <Pressable
                  key={lab.id}
                  accessibilityLabel={`${lab.name} (${lab.code})`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: aktif }}
                  onPress={() => pilih(lab.id)}
                  className={`min-h-touch flex-row items-center justify-between gap-two rounded-md px-three py-two ${
                    aktif
                      ? 'bg-backgroundSelected'
                      : 'active:bg-backgroundSelected'
                  }`}
                >
                  <View className="flex-1">
                    <Text
                      className={`text-small ${
                        aktif
                          ? 'font-semibold text-primary'
                          : 'font-medium text-text'
                      }`}
                      numberOfLines={1}
                    >
                      {lab.name} ({lab.code})
                      {!lab.isActive ? ' · Nonaktif' : ''}
                    </Text>
                    <Text
                      className="text-caption text-textSecondary"
                      numberOfLines={1}
                    >
                      {lab.building}
                    </Text>
                  </View>
                  {aktif ? (
                    <Text className="text-small font-bold text-primary">
                      ✓
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </>
  );

  const nonaktif = disabled || daftarLab.length === 0;

  return (
    <View className="gap-two">
      <Pressable
        accessibilityLabel={`${accessibilityLabel}. Terpilih ${terpilih ? terpilih.name : 'belum dipilih'}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: terbuka, disabled: nonaktif }}
        disabled={nonaktif}
        onPress={() => {
          if (dalamModal) {
            setTerbuka((sebelum) => !sebelum);
            setKataKunci('');
          } else {
            setTerbuka(true);
          }
        }}
        className={`min-h-touch flex-row items-center justify-between gap-two rounded-md border border-border bg-backgroundElement px-three ${
          nonaktif ? 'opacity-50' : 'active:bg-backgroundSelected'
        }`}
      >
        <Text
          className={`flex-1 text-small ${
            terpilih ? 'font-medium text-text' : 'text-textSecondary'
          }`}
          numberOfLines={1}
        >
          {terpilih
            ? `${terpilih.name} (${terpilih.code})`
            : 'Pilih lab fisik utama'}
        </Text>
        <Text className="text-small text-textSecondary">
          {terbuka && dalamModal ? '▴' : '▾'}
        </Text>
      </Pressable>

      {dalamModal && terbuka ? (
        <View className="gap-two rounded-lg border border-border bg-surfaceMuted p-two">
          {daftarIsi}
        </View>
      ) : null}

      {!dalamModal ? (
        <Modal
          animationType="fade"
          onRequestClose={tutup}
          statusBarTranslucent
          transparent
          visible={terbuka}
        >
          <View className="flex-1 items-center justify-center bg-overlay/50 px-four">
            <Pressable
              accessibilityLabel="Tutup pemilih lab fisik"
              accessibilityRole="button"
              className="absolute inset-0"
              onPress={tutup}
            />

            <View
              accessibilityViewIsModal
              className="w-full max-w-md gap-three rounded-xl border border-border bg-backgroundElement p-four"
              style={gayaBayangan}
            >
              <View className="flex-row items-center justify-between gap-two">
                <Text className="text-subtitle font-semibold text-text">
                  Pilih Lab Fisik Utama
                </Text>
                <Pressable
                  accessibilityLabel="Tutup daftar lab fisik"
                  accessibilityRole="button"
                  onPress={tutup}
                  className="min-h-touch min-w-touch items-center justify-center rounded-md px-two active:bg-backgroundSelected"
                >
                  <Text className="text-small font-semibold text-textSecondary">
                    Tutup
                  </Text>
                </Pressable>
              </View>

              {daftarIsi}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
