import { useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SukiLoginLogo } from '@/components/login/SukiLoginLogo';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { ApiError } from '@/services/api';
import { authService } from '@/services/authService';

type FocusedField = 'email' | 'senha' | 'confirmar' | null;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyError(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) {
    return 'Muitas tentativas. Aguarde um minuto e tente novamente.';
  }
  const message = error instanceof Error ? error.message : '';
  if (message === 'Email not found') {
    return 'Não encontramos uma conta com esse e-mail.';
  }
  return message || 'Não foi possível concluir. Tente novamente.';
}

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; redirect?: string }>();
  const [email, setEmail] = useState((params.email ?? '').replace(/\s+/g, ''));
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [focusedField, setFocusedField] = useState<FocusedField>(null);

  const senhaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmarRef = useRef<ComponentRef<typeof TextInput>>(null);

  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const isFormValid = isEmailValid && senha.length >= 6 && confirmar.length > 0;

  function handleBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/login');
    }
  }

  async function submitReset() {
    if (isLoading || !isFormValid) return;
    setErrorMessage('');

    if (senha !== confirmar) {
      setErrorMessage('As senhas não coincidem.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword({ email: email.trim(), novaSenha: senha });
      router.dismissTo({
        pathname: '/login',
        params: {
          reset: '1',
          email: email.trim(),
          ...(params.redirect ? { redirect: params.redirect } : {}),
        },
      });
    } catch (error) {
      setErrorMessage(friendlyError(error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Button
          icon="back"
          variant="neutral"
          size="sm"
          accessibilityLabel="Voltar"
          onPress={handleBack}
          style={styles.backBtn}
        />
        <Text style={[typography.pageTitle, styles.headerTitle]}>Redefinir senha</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <View style={styles.logoWrapper}>
              <SukiLoginLogo width={116} />
            </View>

            <View style={styles.form}>
              <Text style={styles.intro}>
                Informe o e-mail da sua conta e escolha uma nova senha.
              </Text>

              <Text style={typography.label}>E-mail</Text>
              <TextInput
                value={email}
                onChangeText={(value: string) => setEmail(value.replace(/\s+/g, ''))}
                placeholder="Ex. joao@email.com"
                placeholderTextColor={colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => senhaRef.current?.focus()}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                style={[
                  surfaces.input,
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                ]}
              />

              <Text style={typography.label}>Nova senha</Text>
              <TextInput
                ref={senhaRef}
                value={senha}
                onChangeText={setSenha}
                placeholder="Crie uma senha (mín. 6 caracteres)"
                placeholderTextColor={colors.muted}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => confirmarRef.current?.focus()}
                onFocus={() => setFocusedField('senha')}
                onBlur={() => setFocusedField(null)}
                style={[
                  surfaces.input,
                  styles.input,
                  focusedField === 'senha' && styles.inputFocused,
                ]}
              />

              <Text style={typography.label}>Confirmar nova senha</Text>
              <TextInput
                ref={confirmarRef}
                value={confirmar}
                onChangeText={setConfirmar}
                placeholder="Confirme sua nova senha"
                placeholderTextColor={colors.muted}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                submitBehavior="blurAndSubmit"
                onSubmitEditing={() => void submitReset()}
                onFocus={() => setFocusedField('confirmar')}
                onBlur={() => setFocusedField(null)}
                style={[
                  surfaces.input,
                  styles.input,
                  focusedField === 'confirmar' && styles.inputFocused,
                ]}
              />

              <Button
                title={isLoading ? 'Aguarde...' : 'Redefinir senha'}
                variant="primary"
                size="lg"
                fullWidth
                loading={isLoading}
                disabled={isLoading || !isFormValid}
                onPress={() => void submitReset()}
                style={styles.submitBtn}
              />
            </View>

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.background,
  },
  backBtn: {
    alignSelf: 'center',
  },
  headerTitle: {
    includeFontPadding: false,
    textAlignVertical: 'center',
    lineHeight: 24,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  container: {
    width: '100%',
    gap: 14,
  },
  logoWrapper: {
    alignSelf: 'center',
    marginBottom: 4,
  },
  form: {
    gap: 6,
  },
  intro: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  input: {
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  inputFocused: {
    borderColor: colors.pink,
  },
  submitBtn: {
    marginTop: 6,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  errorText: {
    color: colors.danger,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 13,
  },
});
