import { StyleSheet, Text, View } from 'react-native';
import { SubjectSelector } from '@/components/contact/SubjectSelector';
import { Button } from '@/components/ui/Button';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { FormField } from '@/components/ui/FormField';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces } from '@/constants/theme';
import type { ContactFormValues } from '@/interfaces/contact';

interface ContactFormProps {
  values: ContactFormValues;
  error: string;
  successMessage: string;
  isSubmitting: boolean;
  setField: <K extends keyof ContactFormValues>(field: K, value: ContactFormValues[K]) => void;
  submit: () => void;
}

export function ContactForm({
  values,
  error,
  successMessage,
  isSubmitting,
  setField,
  submit,
}: ContactFormProps) {
  return (
    <View style={[surfaces.card, styles.card]}>
      <SectionTitle title="Envie uma mensagem" />

      <FormField
        label="Nome Completo"
        value={values.name}
        onChangeText={(text) => setField('name', text)}
        placeholder="Seu nome completo"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={80}
        returnKeyType="next"
      />

      <FormField
        label="Telefone"
        value={values.phone}
        onChangeText={(text) => setField('phone', text)}
        placeholder="(00) 0 0000-0000"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={16}
        returnKeyType="next"
      />

      <FormField
        label="E-mail"
        value={values.email}
        onChangeText={(text) => setField('email', text)}
        placeholder="seu@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        maxLength={120}
        returnKeyType="next"
      />

      <FieldLabel>Qual o assunto?</FieldLabel>
      <SubjectSelector
        value={values.subject}
        onChange={(subject) => setField('subject', subject)}
      />

      <FormField
        label="Mensagem"
        value={values.message}
        onChangeText={(text) => setField('message', text)}
        placeholder="Como podemos ajudar?"
        style={styles.messageInput}
        multiline
        textAlignVertical="top"
        maxLength={1000}
      />

      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {successMessage ? (
        <Text accessibilityRole="alert" style={styles.success}>
          {successMessage}
        </Text>
      ) : null}

      <Button
        title={isSubmitting ? 'Enviando...' : 'Enviar Mensagem'}
        icon="send"
        variant="primary"
        size="lg"
        fullWidth
        loading={isSubmitting}
        onPress={submit}
        style={styles.submitBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 16,
    marginHorizontal: 16,
    padding: 18,
  },
  messageInput: {
    minHeight: 112,
    height: 'auto',
    paddingTop: 12,
  },
  error: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    color: colors.danger,
    backgroundColor: colors.dangerBg,
    fontWeight: '600',
    fontSize: 13,
  },
  success: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    color: colors.greenDark,
    backgroundColor: colors.greenBg,
    fontWeight: '600',
    fontSize: 13,
  },
  submitBtn: {
    marginTop: 18,
  },
});
