import { StyleSheet, Text, View } from 'react-native';
import { typography } from '@/constants/theme';

export function HistoryHero() {
  return (
    <View style={styles.hero}>
      <Text style={typography.pageSubtitle}>
        A essência da Suki Doces: doces que encantam, momentos que marcam.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
});
