import { Image, StyleSheet, Text, View } from 'react-native';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { surfaces, typography } from '@/constants/theme';

export function StorySection() {
  return (
    <View style={styles.section}>
      <View style={[surfaces.card, styles.card]}>
        <SectionTitle title="Nossa Paixão" />
        <Text style={typography.body}>
          Na Suki Doces, acreditamos que cada doce carrega uma história. Somos apaixonados por
          criar sobremesas artesanais, feitas com ingredientes selecionados e muito carinho.
        </Text>
        <Text style={typography.body}>
          Nossa missão não é apenas vender doces, mas entregar pequenos pedaços de felicidade que
          transformam o dia de quem os prova. Seja bem-vindo ao nosso mundo doce!
        </Text>
        <Image
          source={require('@/assets/images/candy-wallpaper.jpg')}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel="Aroma e sabor Suki Doces"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  card: {
    gap: 12,
  },
  image: {
    width: '100%',
    height: 210,
    borderRadius: 14,
    marginTop: 4,
  },
});
