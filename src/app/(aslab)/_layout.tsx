import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { SymbolView } from 'expo-symbols';

import { FloatingTabBar } from '@/components/ui';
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
        name="anggota"
        options={{
          title: 'Anggota',
          popToTopOnBlur: true,
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'person.2',
                android: 'groups',
                web: 'groups',
              }}
              tintColor={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
