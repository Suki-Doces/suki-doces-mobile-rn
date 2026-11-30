import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FlyToCartOverlay } from '@/components/cart/FlyToCartOverlay';
import { AiChatModal } from '@/components/chat/AiChatModal';
import { colors } from '@/constants/colors';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerBackTitle: 'Voltar',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.brownDark,
          headerTitleStyle: { fontWeight: '700', fontSize: 20, color: colors.brownDark },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="checkout" options={{ title: 'Finalizar Pedido' }} />
        <Stack.Screen name="orders" options={{ title: 'Meus Pedidos' }} />
        <Stack.Screen name="profile-edit" options={{ title: 'Meus dados' }} />
        <Stack.Screen name="contact" options={{ title: 'Fale Conosco' }} />
        <Stack.Screen name="history" options={{ title: 'Nossa História' }} />
        <Stack.Screen name="verify-email" options={{ title: 'Verificar E-mail' }} />
        <Stack.Screen name="login" options={{ presentation: 'modal', headerShown: false }} />
      </Stack>

      <AiChatModal />
      <FlyToCartOverlay />
    </SafeAreaProvider>
  );
}
