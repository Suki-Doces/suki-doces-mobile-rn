import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { FieldLabel } from '@/components/ui/FieldLabel';
import { colors } from '@/constants/colors';
import { surfaces } from '@/constants/theme';

interface FormFieldProps extends TextInputProps {
  label: string;
}

export function FormField({ label, style, ...inputProps }: FormFieldProps) {
  return (
    <>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[surfaces.input, styles.input, style]}
        {...inputProps}
      />
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    paddingVertical: 12,
  },
});
