import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { AboutCallout } from '@/components/home/AboutCallout';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { IceCreamSection } from '@/components/home/IceCreamSection';
import { PromoBannersSection } from '@/components/home/PromoBannersSection';
import { ShortCatalog } from '@/components/home/ShortCatalog';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { PageHeader } from '@/components/ui/PageHeader';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { ProductItem } from '@/interfaces/home';
import { productService } from '@/services/productService';

export default function HomeScreen() {
  const [bestSellers, setBestSellers] = useState<ProductItem[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    try {
      const [best, arrivals] = await Promise.all([
        productService.getBestSellers(),
        productService.getNewArrivals(),
      ]);

      let availableBest = best.filter((p) => (p.stock ?? 0) > 0);
      const availableArrivals = arrivals.filter((p) => (p.stock ?? 0) > 0);

      if (availableBest.length === 0 && availableArrivals.length === 0) {
        const all = await productService.getProducts();
        availableBest = all.filter((p) => (p.stock ?? 0) > 0);
      }

      setBestSellers(availableBest);
      setNewArrivals(availableArrivals);
      setError('');
    } catch (err) {
      setError((err as Error).message || 'Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  if (loading) {
    return <LoadingState variant="home" message="Carregando vitrine..." safeTop />;
  }

  if (error && bestSellers.length === 0 && newArrivals.length === 0) {
    return (
      <Screen contentContainerStyle={styles.errorScreen}>
        <View style={[surfaces.card, styles.errorCard]}>
          <Icon name="searchEmpty" size={44} color={colors.muted} />
          <Text style={typography.sectionTitle}>Servidor indisponível</Text>
          <Text style={[typography.body, styles.centerText]}>{error}</Text>
          <Button
            title="Tentar novamente"
            variant="primary"
            size="md"
            onPress={() => {
              setLoading(true);
              void loadHome();
            }}
          />
        </View>
      </Screen>
    );
  }

  const heroItems = bestSellers.length > 0 ? bestSellers : newArrivals;

  return (
    <Screen
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void loadHome();
          }}
          tintColor={colors.pink}
        />
      }
    >
      <View style={styles.headerWrap}>
        <PageHeader title="Bem-vindo" />
      </View>

      <HeroCarousel items={heroItems} />
      <AboutCallout />
      <ShortCatalog bestSellers={bestSellers} newArrivals={newArrivals} />
      <PromoBannersSection />
      <IceCreamSection />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
  },
  headerWrap: {
    paddingHorizontal: 16,
  },
  errorScreen: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  errorCard: {
    alignItems: 'center',
    gap: 10,
    padding: 24,
  },
  centerText: {
    textAlign: 'center',
  },
});
