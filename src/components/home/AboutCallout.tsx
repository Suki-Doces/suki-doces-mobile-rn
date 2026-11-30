import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { surfaces, typography } from '@/constants/theme';

export function AboutCallout() {
  const router = useRouter();

  return (
    <View style={[surfaces.card, styles.section]}>
      <SectionTitle title="Doces que encantam, momentos que marcam!" />
      <Text style={typography.body}>
        Na Suki Doces, somos apaixonados por transformar ingredientes de qualidade em verdadeiras
        experiências de sabor. Cada doce conta um pouquinho da nossa história.
      </Text>
      <Button
        title="Ver catálogo"
        icon="products"
        variant="primary"
        size="md"
        onPress={() => router.push('/(tabs)/catalog')}
        style={styles.btn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginHorizontal: 16,
    gap: 10,
  },
  btn: {
    marginTop: 4,
  },
});
