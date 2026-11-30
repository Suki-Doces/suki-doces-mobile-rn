import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces } from '@/constants/theme';
import { userService } from '@/services/userService';

export default function VerifyEmailScreen() {
  const { token: paramToken } = useLocalSearchParams<{ token?: string }>();
  const router = useRouter();

  const [token, setToken] = useState(paramToken ?? '');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function verify(value: string) {
    const trimmed = value.trim();
    if (!trimmed) {
      setStatus('error');
      setMessage('Informe o token de verificação enviado para o seu e-mail.');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      await userService.verifyEmail(trimmed);
      setStatus('success');
      setMessage('E-mail verificado com sucesso! Você já pode entrar na sua conta.');
    } catch (err) {
      setStatus('error');
      setMessage((err as Error).message || 'Token inválido ou expirado.');
    }
  }

  useEffect(() => {
    if (paramToken) {
      void verify(paramToken);
    }
  }, [paramToken]);

  return (
    <Screen safeTop={false} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={[surfaces.card, styles.card]}>
        <SectionTitle
          title="Confirmar e-mail"
          subtitle="Cole abaixo o token recebido no link de verificação enviado para o seu e-mail."
        />

        <TextInput
          value={token}
          onChangeText={setToken}
          placeholder="Token de verificação"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[surfaces.input, styles.input]}
        />

        <Button
          title="Verificar e-mail"
          variant="primary"
          size="lg"
          fullWidth
          loading={status === 'loading'}
          onPress={() => verify(token)}
        />

        {status === 'success' && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{message}</Text>
            <Button
              title="Ir para o Login"
              variant="brown"
              size="sm"
              onPress={() => router.replace('/login')}
            />
          </View>
        )}

        {status === 'error' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{message}</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  card: { gap: 14, padding: 20 },
  input: { backgroundColor: colors.background },
  successBox: { padding: 14, borderRadius: 14, backgroundColor: colors.greenBg, gap: 10 },
  successText: { color: colors.greenDark, fontWeight: '600' },
  errorBox: { padding: 14, borderRadius: 14, backgroundColor: colors.dangerBg },
  errorText: { color: colors.danger, fontWeight: '600' },
});
