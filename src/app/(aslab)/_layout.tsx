import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { SymbolView } from 'expo-symbols';

import { FloatingTabBar } from '@/components/ui';
import { AslabPreviewProvider } from '@/features/aslab/aslab-preview-store';
import { useTabBarLayout } from '@/hooks/use-tab-bar-layout';

/**
 * Bar hanya tampil di layar utama tab. Layar detail, form, dan review
 * memakai seluruh tinggi layar, jadi bar disembunyikan agar aksi di bawah
 * tidak tertutup pill.
 */
export default function AslabLayout() {
  const { layarUtama, sceneStyle } = useTabBarLayout();

  function TabBarAslab(props: BottomTabBarProps) {
    if (!layarUtama) {
      return null;
    }

    return <FloatingTabBar {...props} />;
  }

  return (
    <AslabPreviewProvider>
      <Tabs
        tabBar={(props) => <TabBarAslab {...props} />}
        screenOptions={{ headerShown: false, sceneStyle }}
      >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'square.grid.2x2',
                android: 'dashboard',
                web: 'dashboard',
              }}
              tintColor={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="lab"
        options={{
          title: 'Lab',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'building.2',
                android: 'science',
                web: 'science',
              }}
              tintColor={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="distribusi"
        options={{
          title: 'Distribusi',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'arrow.triangle.branch',
                android: 'alt_route',
                web: 'alt_route',
              }}
              tintColor={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="monitoring"
        options={{
          title: 'Monitoring',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'waveform.path.ecg',
                android: 'monitoring',
                web: 'monitoring',
              }}
              tintColor={color}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="keuangan"
        options={{
          title: 'Keuangan',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'banknote',
                android: 'payments',
                web: 'payments',
              }}
              tintColor={color}
            />
          ),
        }}
      />
    </Tabs>
    </AslabPreviewProvider>
  );
}
