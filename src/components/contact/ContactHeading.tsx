import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@/constants/theme';

export function ContactHeading() {
  return (
    <View style={styles.heading}>
      <Text style={typography.pageSubtitle}>
        Estamos aqui para ajudar! Envie sua mensagem ou use nossos canais diretos.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
});
