
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Screen } from '@/components/ui';
import { MaxContentWidth } from '@/constants/theme';
import { useRuangBawahKonten } from '@/hooks/use-tab-bar-layout';

import { HeaderAslab } from './header-aslab';

type KerangkaScrollContextValue = {
  gulirKeBawah: () => void;
};

const KerangkaScrollContext = createContext<KerangkaScrollContextValue>({
  gulirKeBawah: () => {},
});

export function useKerangkaScroll() {
  return useContext(KerangkaScrollContext);
}

type KerangkaTabAslabProps = {
  judul: string;
  subjudul?: string;
  children: ReactNode;
};

/**
 * Kerangka tata letak bersama untuk tab utama Aslab agar safe area,
 * lebar maksimum tablet, dan jarak bawah untuk FloatingTabBar/keyboard konsisten.
 */
export function KerangkaTabAslab({
  judul,
  subjudul,
  children,
}: KerangkaTabAslabProps) {
  const ruangBawah = useRuangBawahKonten();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const gulirKeBawah = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  }, []);

  return (
    <KerangkaScrollContext.Provider value={{ gulirKeBawah }}>
      <Screen edges={['top', 'left', 'right']} padded={false}>
        <KeyboardAvoidingView
          behavior="padding"
          className="flex-1"
          keyboardVerticalOffset={0}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingBottom: ruangBawah + 24 }}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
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
        </KeyboardAvoidingView>
      </Screen>
    </KerangkaScrollContext.Provider>
  );
}
