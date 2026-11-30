import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { BottomNavigation } from '@/components/layout/BottomNavigation';

export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Início' }} />
        <Tabs.Screen name="catalog" options={{ title: 'Catálogo' }} />
        <Tabs.Screen name="cart" options={{ title: 'Carrinho' }} />
        <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
      </Tabs>

      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
