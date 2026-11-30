import { StyleSheet, Text } from 'react-native';
import { typography } from '@/constants/theme';

export function FieldLabel({ children }: { children: string }) {
  return <Text style={[typography.label, styles.label]}>{children}</Text>;
}

const styles = StyleSheet.create({
  label: {
    marginTop: 14,
    marginBottom: 6,
  },
});
