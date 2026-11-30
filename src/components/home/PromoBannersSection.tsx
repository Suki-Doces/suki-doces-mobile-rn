import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '@/components/ui/Button';
import { colors, gradients } from '@/constants/colors';

export function PromoBannersSection() {
  const router = useRouter();

  return (
    <View style={styles.adsFlavours}>
      <LinearGradient
        colors={gradients.greenPromo}
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[styles.afBanner, styles.afOne]}
      >
        <View style={styles.afContent}>
          <Text style={styles.title}>100% natural</Text>
          <Text style={styles.subtitle}>Cremoso e saboroso. Opções sem lactose.</Text>
          <Button
            title="Ver sorvetes"
            variant="glass"
            size="sm"
            onPress={() =>
              router.push({ pathname: '/(tabs)/catalog', params: { busca: 'sorvete' } })
            }
          />
        </View>
      </LinearGradient>

      <LinearGradient
        colors={gradients.orangePromo}
        start={{ x: 0.2, y: 0.2 }}
        end={{ x: 0.9, y: 0.9 }}
        style={[styles.afBanner, styles.afTwo]}
      >
        <View style={styles.afContent}>
          <Text style={styles.title}>Frete grátis</Text>
          <Text style={styles.subtitle}>
            Em Diadema a partir de R$ 50 e na capital/ABC a partir de R$ 100.
          </Text>
          <Button
            title="Ver doces"
            variant="glass"
            size="sm"
            onPress={() => router.push('/(tabs)/catalog')}
          />
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  adsFlavours: { marginHorizontal: 16, flexDirection: 'column', gap: 6 },
  afBanner: {
    width: '100%',
    minHeight: 148,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  afOne: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 10,
    borderBottomRightRadius: 10,
  },
  afTwo: {
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  afContent: { alignItems: 'center', gap: 8 },
  title: { color: colors.white, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: colors.white, fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
