import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { SearchBar } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';

export type OpsiDropdownCari = {
  nilai: string;
  label: string;
  sublabel?: string;
};

type PilihDropdownCariProps = {
  label: string;
  nilai: string;
  opsi: OpsiDropdownCari[];
  onPilih: (nilai: string) => void;
  placeholder?: string;
  placeholderCari?: string;
  pesanKosong?: string;
  disabled?: boolean;
  dalamModal?: boolean;
};

/**
 * Dropdown pemilih dengan kolom pencarian untuk daftar kelas atau anggota.
 */
export function PilihDropdownCari({
  label,
  nilai,
  opsi,
  onPilih,
  placeholder = 'Pilih salah satu',
  placeholderCari = 'Cari...',
  pesanKosong = 'Tidak ada pilihan yang cocok.',
  disabled = false,
  dalamModal = false,
}: PilihDropdownCariProps) {
  const tema = useTheme();
  const [terbuka, setTerbuka] = useState(false);
  const [kueri, setKueri] = useState('');

  const terpilih = opsi.find((item) => item.nilai === nilai);

  const opsiTersaring = useMemo(() => {
    const kataKunci = kueri.trim().toLowerCase();
    if (!kataKunci) return opsi;
    return opsi.filter(
      (item) =>
        item.label.toLowerCase().includes(kataKunci) ||
        (item.sublabel?.toLowerCase().includes(kataKunci) ?? false),
    );
  }, [kueri, opsi]);

  function tutupModal() {
    setTerbuka(false);
    setKueri('');
  }

  function pilihOpsi(nilaiBaru: string) {
    tutupModal();
    onPilih(nilaiBaru);
  }

  const daftarIsi = (
    <>
      <SearchBar
        accessibilityLabel={`Cari ${label}`}
        nilai={kueri}
        onUbah={setKueri}
        placeholder={placeholderCari}
      />

      <ScrollView
        className={dalamModal ? 'max-h-48' : 'max-h-80'}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {opsiTersaring.length === 0 ? (
          <View className="py-four">
            <Text className="text-center text-small text-textSecondary">
              {pesanKosong}
            </Text>
          </View>
        ) : (
          <View className="gap-one">
            {opsiTersaring.map((item) => {
              const aktif = item.nilai === nilai;
              return (
                <Pressable
                  key={item.nilai}
                  accessibilityLabel={
                    item.sublabel
                      ? `${item.label}, ${item.sublabel}`
                      : item.label
                  }
                  accessibilityRole="button"
                  accessibilityState={{ selected: aktif }}
                  onPress={() => pilihOpsi(item.nilai)}
                  className={`min-h-touch flex-row items-center justify-between gap-two rounded-md px-three py-two ${
                    aktif
                      ? 'bg-backgroundSelected'
                      : 'active:bg-backgroundSelected'
                  }`}
                >
                  <View className="flex-1">
                    <Text
                      className={`text-body ${
                        aktif
                          ? 'font-semibold text-primary'
                          : 'text-text'
                      }`}
                    >
                      {item.label}
                    </Text>
                    {item.sublabel ? (
                      <Text className="text-caption text-textSecondary">
                        {item.sublabel}
                      </Text>
                    ) : null}
                  </View>

                  {aktif ? (
                    <SymbolView
                      name={{
                        ios: 'checkmark',
                        android: 'check',
                        web: 'check',
                      }}
                      size={18}
                      tintColor={tema.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </>
  );

  return (
    <View className="gap-two">
      <Pressable
        accessibilityLabel={`${label}. ${terpilih ? `Terpilih ${terpilih.label}` : placeholder}`}
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: terbuka }}
        disabled={disabled}
        onPress={() => {
          setKueri('');
          if (dalamModal) {
            setTerbuka((sebelum) => !sebelum);
          } else {
            setTerbuka(true);
          }
        }}
        className={`min-h-touch flex-row items-center justify-between gap-two rounded-md border border-border bg-backgroundElement px-three py-two ${
          disabled ? 'opacity-50' : 'active:bg-backgroundSelected'
        }`}
      >
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className={`text-body ${
              terpilih ? 'font-medium text-text' : 'text-textSecondary'
            }`}
          >
            {terpilih ? terpilih.label : placeholder}
          </Text>
          {terpilih?.sublabel ? (
            <Text numberOfLines={1} className="text-caption text-textSecondary">
              {terpilih.sublabel}
            </Text>
          ) : null}
        </View>

        <SymbolView
          name={{
            ios: terbuka && dalamModal ? 'chevron.up' : 'chevron.down',
            android: terbuka && dalamModal ? 'expand_less' : 'expand_more',
            web: terbuka && dalamModal ? 'expand_less' : 'expand_more',
          }}
          size={18}
          tintColor={tema.textSecondary}
        />
      </Pressable>

      {dalamModal && terbuka ? (
        <View className="gap-two rounded-lg border border-border bg-surfaceMuted p-two">
          {daftarIsi}
        </View>
      ) : null}

      {!dalamModal ? (
        <Modal
          animationType="fade"
          onRequestClose={tutupModal}
          statusBarTranslucent
          transparent
          visible={terbuka}
        >
          <View className="flex-1 justify-center bg-overlay/50 px-four">
            <Pressable
              accessibilityLabel={`Tutup pilihan ${label}`}
              accessibilityRole="button"
              className="absolute inset-0"
              onPress={tutupModal}
            />

            <View
              accessibilityViewIsModal
              className="gap-three rounded-lg border border-border bg-backgroundElement p-four"
            >
              <View className="flex-row items-center justify-between gap-two">
                <Text className="flex-1 text-subtitle font-semibold text-text">
                  {label}
                </Text>
                <Pressable
                  accessibilityLabel={`Tutup ${label}`}
                  accessibilityRole="button"
                  onPress={tutupModal}
                  className="h-touch w-touch items-center justify-center rounded-full active:bg-backgroundSelected"
                >
                  <SymbolView
                    name={{
                      ios: 'xmark',
                      android: 'close',
                      web: 'close',
                    }}
                    size={18}
                    tintColor={tema.textSecondary}
                  />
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
