import { useEffect, useRef, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  Animated,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SukiLoginLogo } from '@/components/login/SukiLoginLogo';
import { Button } from '@/components/ui/Button';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { authService } from '@/services/authService';

type FocusedField =
  | 'login-email'
  | 'login-senha'
  | 'reg-nome'
  | 'reg-telefone'
  | 'reg-email'
  | 'reg-senha'
  | 'reg-confirmar'
  | null;

interface LoginBoxProps {
  redirectTo?: string;
  passwordReset?: boolean;
  prefillEmail?: string;
}

function formatPhoneMask(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
}

export function LoginBox({ redirectTo, passwordReset, prefillEmail }: LoginBoxProps) {
  const router = useRouter();

  const [isLoginMode, setIsLoginMode] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [infoMessage, setInfoMessage] = useState<string>('');
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [switchWidth, setSwitchWidth] = useState<number>(0);

  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    email: '',
    senha: '',
    confirmar_senha: '',
  });

  // Refs dos campos para avançar automaticamente ao pressionar "Próximo" no teclado
  const loginPasswordRef = useRef<TextInput>(null);
  const regPhoneRef = useRef<TextInput>(null);
  const regEmailRef = useRef<TextInput>(null);
  const regPasswordRef = useRef<TextInput>(null);
  const regConfirmRef = useRef<TextInput>(null);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const pageFadeAnim = useRef(new Animated.Value(1)).current;
  const pageTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!passwordReset) return;
    setIsLoginMode(true);
    setErrorMessage('');
    setInfoMessage('Senha redefinida com sucesso!');
    if (prefillEmail) {
      setFormData((prev) => ({ ...prev, email: prefillEmail, senha: '' }));
    }
  }, [passwordReset, prefillEmail]);

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: isLoginMode ? 0 : 1,
      useNativeDriver: true,
      friction: 6,
      tension: 80,
    }).start();

    pageFadeAnim.setValue(0);
    pageTranslateY.setValue(14);
    Animated.parallel([
      Animated.timing(pageFadeAnim, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.spring(pageTranslateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 160,
      }),
    ]).start();
  }, [isLoginMode, slideAnim, pageFadeAnim, pageTranslateY]);

  function openForgotPassword() {
    router.push({
      pathname: '/forgot-password',
      params: {
        ...(formData.email.trim() ? { email: formData.email.trim() } : {}),
        ...(redirectTo ? { redirect: redirectTo } : {}),
      },
    });
  }

  function selectMode(loginMode: boolean) {
    if (loginMode === isLoginMode) return;
    setIsLoginMode(loginMode);
    setErrorMessage('');
    setFormData((prev) => ({ ...prev, senha: '', confirmar_senha: '' }));
  }

  function setField<K extends keyof typeof formData>(field: K, value: string) {
    setFormData((prev) => ({
      ...prev,
      [field]:
        field === 'telefone'
          ? formatPhoneMask(value)
          : field === 'email'
            ? value.replace(/\s+/g, '')
            : value,
    }));
  }

  function handleSwitchLayout(event: LayoutChangeEvent) {
    setSwitchWidth(event.nativeEvent.layout.width);
  }

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim());
  const isLoginFormValid = isEmailValid && formData.senha.trim().length > 0;
  const isRegisterFormValid =
    formData.nome.trim().length > 0 &&
    formData.telefone.replace(/\D/g, '').length >= 10 &&
    isEmailValid &&
    formData.senha.length >= 6 &&
    formData.confirmar_senha.length > 0;

  const isSubmitDisabled = isLoading || (isLoginMode ? !isLoginFormValid : !isRegisterFormValid);

  async function onSubmit() {
    if (isSubmitDisabled) return;

    setErrorMessage('');
    setInfoMessage('');

    if (!isLoginMode && formData.senha !== formData.confirmar_senha) {
      setErrorMessage('As senhas não coincidem.');
      return;
    }

    setIsLoading(true);
    const destination = (redirectTo || '/(tabs)') as Href;

    try {
      if (isLoginMode) {
        await authService.login(formData.email, formData.senha);
        router.replace(destination);
      } else {
        const result = await authService.register({
          nome: formData.nome,
          telefone: formData.telefone,
          email: formData.email,
          senha: formData.senha,
        });
        if (result.status === 'verification-pending') {
          setIsLoginMode(true);
          setInfoMessage('Conta criada! Confirme o seu e-mail pelo link enviado e depois entre.');
        } else {
          router.replace(destination);
        }
      }
    } catch (error) {
      const message = (error as Error).message;
      setErrorMessage(
        isLoginMode
          ? message === 'Invalid credentials'
            ? 'E-mail ou senha incorretos.'
            : message === 'Email address is not verified'
              ? 'Confirme seu e-mail antes de entrar. Você pode validar seu token em "Verificar E-mail".'
              : message
          : message === 'Email already registered'
            ? 'E-mail já cadastrado. Faça o login ou use outro e-mail.'
            : message,
      );
    } finally {
      setIsLoading(false);
    }
  }

  const sliderTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, (switchWidth - 10) / 2)],
  });

  return (
    <View style={styles.container}>
      <View style={styles.logoWrapper}>
        <SukiLoginLogo width={116} />
      </View>

      <View style={styles.loginSwitchContainer} onLayout={handleSwitchLayout}>
        <Animated.View
          style={[
            styles.loginSliderBg,
            {
              width: switchWidth > 0 ? (switchWidth - 10) / 2 : '50%',
              transform: [{ translateX: sliderTranslateX }],
            },
          ]}
        />
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: isLoginMode }}
          style={styles.lgnTabLabel}
          onPress={() => selectMode(true)}
        >
          <Text style={[styles.lgnTabText, isLoginMode && styles.lgnTabTextActive]}>Entrar</Text>
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: !isLoginMode }}
          style={styles.lgnTabLabel}
          onPress={() => selectMode(false)}
        >
          <Text style={[styles.lgnTabText, !isLoginMode && styles.lgnTabTextActive]}>
            Cadastrar
          </Text>
        </Pressable>
      </View>

      <Animated.View
        style={{
          opacity: pageFadeAnim,
          transform: [{ translateY: pageTranslateY }],
        }}
      >
        {isLoginMode ? (
          <View style={styles.form}>
            <Text style={typography.label}>E-mail</Text>
            <TextInput
              value={formData.email}
              onChangeText={(v) => setField('email', v)}
              placeholder="Ex. joao@email.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => loginPasswordRef.current?.focus()}
              onFocus={() => setFocusedField('login-email')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'login-email' && styles.inputFocused,
              ]}
            />

            <Text style={typography.label}>Senha</Text>
            <TextInput
              ref={loginPasswordRef}
              value={formData.senha}
              onChangeText={(v) => setField('senha', v)}
              placeholder="Sua senha"
              placeholderTextColor={colors.muted}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={() => void onSubmit()}
              onFocus={() => setFocusedField('login-senha')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'login-senha' && styles.inputFocused,
              ]}
            />

            <Pressable
              accessibilityRole="link"
              onPress={openForgotPassword}
              hitSlop={8}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotLinkText}>Esqueci minha senha</Text>
            </Pressable>

            <Button
              title={isLoading ? 'Aguarde...' : 'Entrar'}
              variant="primary"
              size="lg"
              fullWidth
              loading={isLoading}
              disabled={isSubmitDisabled}
              onPress={onSubmit}
              style={styles.submitBtn}
            />
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={typography.label}>Nome Completo</Text>
            <TextInput
              value={formData.nome}
              onChangeText={(v) => setField('nome', v)}
              placeholder="Ex. João Silva"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => regPhoneRef.current?.focus()}
              onFocus={() => setFocusedField('reg-nome')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'reg-nome' && styles.inputFocused,
              ]}
            />

            <Text style={typography.label}>Telefone</Text>
            <TextInput
              ref={regPhoneRef}
              value={formData.telefone}
              onChangeText={(v) => setField('telefone', v)}
              placeholder="(11) 99999-9999"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              maxLength={16}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => regEmailRef.current?.focus()}
              onFocus={() => setFocusedField('reg-telefone')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'reg-telefone' && styles.inputFocused,
              ]}
            />

            <Text style={typography.label}>E-mail</Text>
            <TextInput
              ref={regEmailRef}
              value={formData.email}
              onChangeText={(v) => setField('email', v)}
              placeholder="Ex. joao@email.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => regPasswordRef.current?.focus()}
              onFocus={() => setFocusedField('reg-email')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'reg-email' && styles.inputFocused,
              ]}
            />

            <Text style={typography.label}>Senha</Text>
            <TextInput
              ref={regPasswordRef}
              value={formData.senha}
              onChangeText={(v) => setField('senha', v)}
              placeholder="Crie uma senha (mín. 6 caracteres)"
              placeholderTextColor={colors.muted}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => regConfirmRef.current?.focus()}
              onFocus={() => setFocusedField('reg-senha')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'reg-senha' && styles.inputFocused,
              ]}
            />

            <Text style={typography.label}>Confirmar Senha</Text>
            <TextInput
              ref={regConfirmRef}
              value={formData.confirmar_senha}
              onChangeText={(v) => setField('confirmar_senha', v)}
              placeholder="Confirme sua senha"
              placeholderTextColor={colors.muted}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={() => void onSubmit()}
              onFocus={() => setFocusedField('reg-confirmar')}
              onBlur={() => setFocusedField(null)}
              style={[
                surfaces.input,
                styles.input,
                focusedField === 'reg-confirmar' && styles.inputFocused,
              ]}
            />

            <Button
              title={isLoading ? 'Aguarde...' : 'Cadastrar'}
              variant="primary"
              size="lg"
              fullWidth
              loading={isLoading}
              disabled={isSubmitDisabled}
              onPress={onSubmit}
              style={styles.submitBtn}
            />
          </View>
        )}

        {infoMessage ? (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>{infoMessage}</Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 14,
  },
  logoWrapper: {
    alignSelf: 'center',
    marginBottom: 4,
  },
  loginSwitchContainer: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: colors.pinkSoft,
    borderRadius: 999,
    padding: 5,
    marginBottom: 6,
  },
  loginSliderBg: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    backgroundColor: colors.surface,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  lgnTabLabel: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  lgnTabText: {
    color: colors.muted,
    fontWeight: '600',
    fontSize: 14,
  },
  lgnTabTextActive: {
    color: colors.pink,
    fontWeight: '800',
  },
  form: {
    gap: 6,
  },
  input: {
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  inputFocused: {
    borderColor: colors.pink,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  forgotLinkText: {
    color: colors.pink,
    fontWeight: '800',
    fontSize: 14,
  },
  submitBtn: {
    marginTop: 6,
  },
  errorBox: {
    marginTop: 12,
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
  infoBox: {
    marginTop: 12,
    backgroundColor: colors.greenBg,
    padding: 12,
    borderRadius: 12,
    gap: 10,
    alignItems: 'center',
  },
  infoText: {
    color: colors.greenDark,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 13,
  },
  tokenBtn: {
    alignSelf: 'center',
  },
});
