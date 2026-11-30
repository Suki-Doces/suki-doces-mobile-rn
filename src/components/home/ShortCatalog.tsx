import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Alert,
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Button, ChipButton, StepperPill } from '@/components/ui/Button';
import { ProductImage } from '@/components/ui/ProductImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { ProductItem, QuickProduct, QuickTab } from '@/interfaces/home';
import { cartAnimation } from '@/services/cartAnimation';
import { cartStore } from '@/services/cartStore';

interface ShortCatalogProps {
  bestSellers: ProductItem[];
  newArrivals: ProductItem[];
}

export function ShortCatalog({ bestSellers, newArrivals }: ShortCatalogProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const inStockBestSellers = useMemo<QuickProduct[]>(
    () =>
      bestSellers
        .filter((item) => (item.stock ?? 0) > 0)
        .slice(0, 6)
        .map((item) => ({
          id: `best-${item.id}`,
          productId: item.productId,
          name: item.name,
          price: item.price,
          priceValue: item.priceValue,
          stock: item.stock,
          image: item.image,
          tab: 'bestsellers',
        })),
    [bestSellers],
  );

  const inStockNewArrivals = useMemo<QuickProduct[]>(
    () =>
      newArrivals
        .filter((item) => (item.stock ?? 0) > 0)
        .slice(0, 6)
        .map((item) => ({
          id: `new-${item.id}`,
          productId: item.productId,
          name: item.name,
          price: item.price,
          priceValue: item.priceValue,
          stock: item.stock,
          image: item.image,
          tab: 'releases',
        })),
    [newArrivals],
  );

  const hasBestSellers = inStockBestSellers.length > 0;
  const hasNewArrivals = inStockNewArrivals.length > 0;

  const [activeTab, setActiveTab] = useState<QuickTab>(
    hasBestSellers ? 'bestsellers' : 'releases',
  );

  useEffect(() => {
    if (activeTab === 'bestsellers' && !hasBestSellers && hasNewArrivals) {
      setActiveTab('releases');
    } else if (activeTab === 'releases' && !hasNewArrivals && hasBestSellers) {
      setActiveTab('bestsellers');
    }
  }, [activeTab, hasBestSellers, hasNewArrivals]);

  const visibleProducts =
    activeTab === 'bestsellers' ? inStockBestSellers : inStockNewArrivals;

  function getQty(id: string) {
    return quantities[id] ?? 1;
  }

  function changeQty(id: string, delta: number, maxStock?: number) {
    setQuantities((prev) => {
      const current = prev[id] ?? 1;
      const limit = maxStock && maxStock > 0 ? maxStock : 99;
      const next = Math.min(limit, Math.max(1, current + delta));
      return { ...prev, [id]: next };
    });
  }

  async function handleBuy(product: QuickProduct, event: GestureResponderEvent) {
    const qty = getQty(product.id);
    if (!product.productId) return;

    const { pageX, pageY } = event.nativeEvent;
    cartAnimation.fly({
      startX: pageX,
      startY: pageY,
      image: product.image,
      quantity: qty,
    });

    try {
      await cartStore.add(
        {
          productId: product.productId,
          name: product.name,
          priceValue: product.priceValue,
          image: product.image,
          stock: product.stock,
        },
        qty,
      );
    } catch (error) {
      Alert.alert('Não foi possível adicionar', (error as Error).message);
    }
  }

  if (!hasBestSellers && !hasNewArrivals) return null;

  return (
    <View style={styles.container}>
      <SectionTitle title="Compra rápida" centered />

      <View style={styles.tabsRow}>
        {hasBestSellers ? (
          <ChipButton
            label="Mais vendidos"
            active={activeTab === 'bestsellers'}
            activeVariant="primary"
            onPress={() => setActiveTab('bestsellers')}
          />
        ) : null}
        {hasNewArrivals ? (
          <ChipButton
            label="Lançamentos"
            active={activeTab === 'releases'}
            activeVariant="primary"
            onPress={() => setActiveTab('releases')}
          />
        ) : null}
      </View>

      <View style={styles.grid}>
        {visibleProducts.map((item) => {
          const qty = getQty(item.id);

          return (
            <View key={item.id} style={styles.card}>
              <Pressable
                onPress={() => item.productId && router.push(`/product/${item.productId}`)}
              >
                <View style={styles.imageFrame}>
                  <View style={styles.imageBox}>
                    <ProductImage
                      uri={item.image}
                      style={styles.productImage}
                      resizeMode="cover"
                      placeholderSize={46}
                    />
                  </View>
                </View>

                <View style={styles.titleWrap}>
                  <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </Pressable>

              <View style={styles.cardBody}>
                <Text style={typography.price}>{item.price}</Text>

                <StepperPill
                  value={qty}
                  size="sm"
                  borderRadius={10}
                  fullWidth
                  disableDecrement={qty <= 1}
                  disableIncrement={item.stock !== undefined && qty >= item.stock}
                  onDecrement={() => changeQty(item.id, -1, item.stock)}
                  onIncrement={() => changeQty(item.id, 1, item.stock)}
                />

                <Button
                  title={isTablet ? 'Comprar' : undefined}
                  icon="cartAdd"
                  iconSize={isTablet ? 17 : 20}
                  accessibilityLabel={`Comprar ${item.name}`}
                  variant="primary"
                  size="sm"
                  borderRadius={10}
                  fullWidth
                  onPress={(event) => handleBuy(item, event)}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 0,
    paddingVertical: 16,
    paddingHorizontal: 10,
    backgroundColor: colors.pinkSurface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderPink,
    gap: 12,
  },
  tabsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  card: {
    ...surfaces.card,
    width: '48.8%',
    borderRadius: 16,
    padding: 0,
    overflow: 'hidden',
  },
  imageFrame: {
    padding: 4,
    paddingBottom: 0,
  },
  imageBox: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.pinkSoft,
    borderRadius: 12,
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  titleWrap: {
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  productName: {
    ...typography.cardTitle,
    fontSize: 13.5,
    lineHeight: 17,
    minHeight: 34,
  },
  cardBody: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    paddingTop: 4,
    gap: 6,
  },
});
