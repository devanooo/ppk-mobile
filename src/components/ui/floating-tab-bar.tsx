
import {
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
  GlassView,
} from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { gayaBayangan } from './shadow-style';

const BLUR_WEB = 20;
const TINGGI_KAPSUL = 64;
const TONJOLAN = 30;
const UKURAN_TOMBOL_QR = 64;

const TINGGI_PILL = TINGGI_KAPSUL + Spacing.two * 2;

export const RUANG_BAWAH_KONTEN =
  Spacing.two + TINGGI_PILL + Spacing.three + TONJOLAN;

type FloatingTabBarProps = BottomTabBarProps;

export function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: FloatingTabBarProps) {
  const theme = useTheme();

  const kacaAsli =
    Platform.OS === 'ios' &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable();

  const gayaBlurWeb: ViewStyle | null =
    Platform.OS === 'web'
      ? ({ backdropFilter: `blur(${BLUR_WEB}px)` } as unknown as ViewStyle)
      : null;

  const tabQrIndex = state.routes.findIndex(
    (route) => route.name === 'presensi-qr',
  );

  const routesTanpaQr = state.routes
    .map((route, index) => ({ route, index }))
    .filter(({ route }) => route.name !== 'presensi-qr');

  function renderTab(route: (typeof state.routes)[number], index: number) {
    const { options } = descriptors[route.key];
    const terpilih = state.index === index;
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : (options.title ?? route.name);

    function tekan() {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!terpilih && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    }

    function tekanLama() {
      emitter.emit({ type: 'tabLongPress', target: route.key });
    }

    return (
      <Pressable
        key={route.key}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected: terpilih }}
        onLongPress={tekanLama}
        onPress={tekan}
        className="flex-1 items-center justify-center active:opacity-60"
      >
        <View
          className="min-h-touch w-full items-center justify-center gap-one rounded-pill px-one py-one"
          style={{
            backgroundColor: terpilih
              ? theme.backgroundSelected
              : 'transparent',
          }}
        >
          {options.tabBarIcon?.({
            focused: terpilih,
            color: terpilih ? theme.primary : theme.textSecondary,
            size: 22,
          })}

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            className={`text-caption ${
              terpilih
                ? 'font-semibold text-primary'
                : 'font-medium text-textSecondary'
            }`}
          >
            {label}
          </Text>
        </View>
      </Pressable>
    );
  }

  function renderQrTab() {
    if (tabQrIndex < 0) return null;

    const route = state.routes[tabQrIndex];
    const { options } = descriptors[route.key];
    const terpilih = state.index === tabQrIndex;
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : (options.title ?? route.name);

    function tekan() {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!terpilih && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    }

    function tekanLama() {
      emitter.emit({ type: 'tabLongPress', target: route.key });
    }

    return (
      <Pressable
        key={route.key}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected: terpilih }}
        onLongPress={tekanLama}
        onPress={tekan}
        style={styles.qrButton}
      >
        <View
          style={[
            styles.qrCircle,
            {
              backgroundColor: theme.primary,
              borderColor: theme.background,
            },
            gayaBayangan,
          ]}
        >
          {options.tabBarIcon?.({
            focused: terpilih,
            color: '#FFFFFF',
            size: 28,
          })}
        </View>

        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className={`text-caption ${
            terpilih
              ? 'font-semibold text-primary'
              : 'font-medium text-textSecondary'
          }`}
        >
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      className="absolute bottom-0 left-0 right-0 bg-transparent px-four"
      style={{
        paddingBottom: insets.bottom,
        paddingTop: TONJOLAN,
        zIndex: 10,
        elevation: 10,
      }}
    >
      <View
        className={`w-full self-center rounded-pill ${
          kacaAsli ? '' : 'border border-border/70 bg-background/85'
        }`}
        style={[
          { maxWidth: MaxContentWidth, overflow: 'visible' },
          kacaAsli ? null : gayaBayangan,
          gayaBlurWeb,
        ]}
      >
        {kacaAsli ? (
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: Radius.pill, overflow: 'hidden' },
            ]}
          >
            <GlassView
              glassEffectStyle="regular"
              isInteractive={false}
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}

        <View className="flex-row items-center p-two">
          {routesTanpaQr.map(({ route, index }) => renderTab(route, index))}
        </View>

        {tabQrIndex >= 0 ? (
          <View pointerEvents="box-none" style={styles.qrPosition}>
            {renderQrTab()}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  qrPosition: {
    position: 'absolute',
    top: -TONJOLAN,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
    elevation: 20,
  },
  qrButton: {
    width: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  qrCircle: {
    width: UKURAN_TOMBOL_QR,
    height: UKURAN_TOMBOL_QR,
    borderRadius: UKURAN_TOMBOL_QR / 2,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
