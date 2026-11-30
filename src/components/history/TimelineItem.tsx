import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { Milestone } from '@/interfaces/history';

export function TimelineItem({ year, title, text }: Milestone) {
  return (
    <View style={styles.item}>
      <LinearGradient
        colors={gradients.tactilePrimary}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.yearBadge}
      >
        <Text style={styles.yearText}>{year}</Text>
      </LinearGradient>

      <View style={[surfaces.card, styles.card]}>
        <Text style={typography.cardTitle}>{title}</Text>
        <Text style={typography.body}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    alignItems: 'flex-start',
    gap: 10,
  },
  yearBadge: {
    minWidth: 78,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  yearText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  card: {
    width: '100%',
    gap: 6,
  },
});
