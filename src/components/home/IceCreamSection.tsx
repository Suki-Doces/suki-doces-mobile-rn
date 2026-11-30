import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { iceCreamSteps } from '@/constants/home';
import { surfaces, typography } from '@/constants/theme';

export function IceCreamSection() {
  const router = useRouter();

  return (
    <View style={styles.section}>
      <SectionTitle title="Não somente doces." highlight="Sorvetes e muito mais!" />

      <View style={styles.cardsList}>
        {iceCreamSteps.map((step, index) => (
          <View key={step.id} style={[surfaces.card, styles.stepCard]}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepNum}>{index + 1}</Text>
            </View>
            <View style={styles.stepTextContent}>
              <Text style={typography.cardTitle}>{step.title}</Text>
              <Text style={typography.caption}>{step.description}</Text>
            </View>
            <Icon name="chevronRight" size={16} color={colors.muted} />
          </View>
        ))}
      </View>

      <Button
        title="Conhecer nossa história"
        variant="brown"
        size="md"
        onPress={() => router.push('/history')}
        style={styles.moreButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    gap: 14,
  },
  cardsList: {
    gap: 10,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  stepBadge: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: colors.brandBrown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  stepTextContent: {
    flex: 1,
    gap: 2,
  },
  moreButton: {
    alignSelf: 'center',
    marginTop: 4,
  },
});
