import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from 'expo-glass-effect';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { gayaBayangan } from '@/components/ui/shadow-style';
import { MaxContentWidth, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BLUR_WEB = 20;
const TONJOLAN = 30;
const DURASI_GESER_MS = 220;

/**
 * Navbar mengambang khusus Aslab dengan highlight pill berukuran seragam
 * dan animasi geser halus saat berpindah tab.
 */
export function TabBarAslab({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const theme = useTheme();
  const [lebarKontainer, setLebarKontainer] = useState(0);
  const posisiX = useSharedValue(0);
  const skalaX = useSharedValue(1);
  const skalaY = useSharedValue(1);
  const indeksSebelumnyaRef = useRef(state.index);

  const jumlahTab = Math.max(state.routes.length, 1);
  const lebarTab = lebarKontainer > 0 ? lebarKontainer / jumlahTab : 0;

  useEffect(() => {
    if (lebarTab <= 0) return;

    const targetX = state.index * lebarTab;
    const berpindahTab = indeksSebelumnyaRef.current !== state.index;
    indeksSebelumnyaRef.current = state.index;

    if (!berpindahTab) {
      posisiX.value = targetX;
      return;
    }

    posisiX.value = withTiming(targetX, {
      duration: DURASI_GESER_MS,
      easing: Easing.out(Easing.cubic),
    });

    skalaX.value = withSequence(
      withTiming(0.86, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 150, easing: Easing.out(Easing.back(1.4)) }),
    );
    skalaY.value = withSequence(
      withTiming(0.9, { duration: 90, easing: Easing.out(Easing.quad) }),
      withTiming(1, { duration: 150, easing: Easing.out(Easing.back(1.4)) }),
    );
  }, [lebarTab, posisiX, skalaX, skalaY, state.index]);

  const gayaHighlight = useAnimatedStyle(() => ({
    transform: [
      { translateX: posisiX.value },
      { scaleX: skalaX.value },
      { scaleY: skalaY.value },
    ],
  }));

  function tanganiLayout(event: LayoutChangeEvent) {
    const lebarBaru = event.nativeEvent.layout.width;
    if (lebarBaru > 0 && lebarBaru !== lebarKontainer) {
      setLebarKontainer(lebarBaru);
    }
  }

  const kacaAsli =
    Platform.OS === 'ios' &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable();

  const gayaBlurWeb: ViewStyle | null =
    Platform.OS === 'web'
      ? ({ backdropFilter: `blur(${BLUR_WEB}px)` } as unknown as ViewStyle)
      : null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute bottom-0 left-0 right-0 bg-transparent px-two"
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

        <View className="p-one">
          <View
            onLayout={tanganiLayout}
            className="relative flex-row items-center"
          >
            {lebarTab > 0 ? (
              <Animated.View
                pointerEvents="none"
                className="absolute bottom-0 left-0 top-0 rounded-pill"
                style={[
                  {
                    width: lebarTab,
                    backgroundColor: theme.backgroundSelected,
                  },
                  gayaHighlight,
                ]}
              />
            ) : null}

            {state.routes.map((route, index) => {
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
                    className="min-h-touch w-full items-center justify-center gap-one rounded-pill py-one"
                    style={
                      lebarTab <= 0 && terpilih
                        ? { backgroundColor: theme.backgroundSelected }
                        : undefined
                    }
                  >
                    {options.tabBarIcon?.({
                      focused: terpilih,
                      color: terpilih ? theme.primary : theme.textSecondary,
                      size: 22,
                    })}

                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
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
            })}
          </View>
        </View>
      </View>
    </View>
  );
}
