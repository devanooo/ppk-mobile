import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Screen } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useRuangBawahKonten } from '@/hooks/use-tab-bar-layout';

import { HeaderAslab } from './header-aslab';

type KerangkaTabAslabProps = {
  judul: string;
  subjudul?: string;
  children: ReactNode;
};

/**
 * Kerangka tata letak bersama untuk tab utama Aslab agar safe area,
 * lebar maksimum tablet, dan jarak bawah untuk FloatingTabBar konsisten.
 */
export function KerangkaTabAslab({
  judul,
  subjudul,
  children,
}: KerangkaTabAslabProps) {
  const ruangBawah = useRuangBawahKonten();

  return (
    <Screen edges={['top', 'left', 'right']} padded={false}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: ruangBawah }}
        showsVerticalScrollIndicator={false}
      >
        <View
          className="w-full self-center px-three pt-three"
          style={{ maxWidth: MaxContentWidth }}
        >
          <HeaderAslab />

          <View className="pb-four pt-two">
            <Text
              accessibilityRole="header"
              className="text-title font-bold text-text"
            >
              {judul}
            </Text>
            {subjudul ? (
              <Text className="mt-one text-small text-textSecondary">
                {subjudul}
              </Text>
            ) : null}
          </View>

          {children}
        </View>
      </ScrollView>
    </Screen>
  );
}
