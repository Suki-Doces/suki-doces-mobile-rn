import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { colors, gradients } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { ContactMethod } from '@/interfaces/contact';

export function InfoCard({ icon, title, lines }: ContactMethod) {
  return (
    <View style={[surfaces.card, styles.card]}>
      <LinearGradient
        colors={gradients.tactilePrimary}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.icon}
      >
        <Icon name={icon} color={colors.white} size={22} />
      </LinearGradient>
      <View style={styles.text}>
        <Text style={typography.cardTitle}>{title}</Text>
        {lines.map((line) => (
          <Text key={line} style={typography.caption}>
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
