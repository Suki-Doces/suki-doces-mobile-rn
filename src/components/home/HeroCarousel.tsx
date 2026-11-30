import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  FlatList,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '@/components/ui/Button';
import { ProductImage } from '@/components/ui/ProductImage';
import { colors, gradients } from '@/constants/colors';
import type { CarouselProduct, ProductItem } from '@/interfaces/home';
import { cartAnimation } from '@/services/cartAnimation';
import { cartStore } from '@/services/cartStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.round(SCREEN_WIDTH * 0.8);
const CARD_GAP = 12;
const SIDE_PADDING = Math.round((SCREEN_WIDTH - CARD_WIDTH) / 2);
const AUTOPLAY_MS = 4500;

function AnimatedDot({ active, onPress }: { active: boolean; onPress: () => void }) {
  const anim = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: active ? 1 : 0,
      useNativeDriver: false,
      damping: 16,
      stiffness: 200,
    }).start();
  }, [active, anim]);

  const width = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [7, 22],
  });

  const backgroundColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#d8c2cc', colors.pink],
  });

  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Animated.View style={[styles.dot, { width, backgroundColor }]} />
    </Pressable>
  );
}

interface HeroCarouselProps {
  items: ProductItem[];
}

export function HeroCarousel({ items }: HeroCarouselProps) {
  const router = useRouter();
  const listRef = useRef<FlatList<CarouselProduct>>(null);
  const isDraggingRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);

  const products = useMemo<CarouselProduct[]>(
    () =>
      items
        .filter((item) => (item.stock ?? 0) > 0)
        .slice(0, 5)
        .map((item, index) => ({
          id: String(item.id),
          productId: item.productId,
          rankLabel: index === 0 ? 'Mais Vendido' : `${index + 1}º Destaque`,
          name: item.name,
          price: item.price,
          priceValue: item.priceValue,
          stock: item.stock,
          image: item.image,
        })),
    [items],
  );

  const scrollToIndex = useCallback(
    (index: number) => {
      if (products.length === 0) return;
      const looped = ((index % products.length) + products.length) % products.length;
      listRef.current?.scrollToOffset({
        offset: looped * (CARD_WIDTH + CARD_GAP),
        animated: true,
      });
      setActiveIndex(looped);
    },
    [products.length],
  );

  useEffect(() => {
    if (products.length <= 1) return;
    const timer = setInterval(() => {
      if (!isDraggingRef.current) {
        setActiveIndex((prev) => {
          const next = (prev + 1) % products.length;
          listRef.current?.scrollToOffset({
            offset: next * (CARD_WIDTH + CARD_GAP),
            animated: true,
          });
          return next;
        });
      }
    }, AUTOPLAY_MS);

    return () => clearInterval(timer);
  }, [products.length]);

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (CARD_WIDTH + CARD_GAP));
    if (index >= 0 && index < products.length && index !== activeIndex) {
      setActiveIndex(index);
    }
  }

  async function handleBuy(item: CarouselProduct, event: GestureResponderEvent) {
    if (!item.productId) return;

    const { pageX, pageY } = event.nativeEvent;
    cartAnimation.fly({
      startX: pageX,
      startY: pageY,
      image: item.image,
      quantity: 1,
    });

    try {
      await cartStore.add(
        {
          productId: item.productId,
          name: item.name,
          priceValue: item.priceValue,
          image: item.image,
          stock: item.stock,
        },
        1,
      );
    } catch (error) {
      Alert.alert('Não foi possível adicionar', (error as Error).message);
    }
  }

  if (products.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.carouselRow}>
        <FlatList
          ref={listRef}
          data={products}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + CARD_GAP}
          decelerationRate="fast"
          contentContainerStyle={styles.listContent}
          onScroll={handleScroll}
          onScrollBeginDrag={() => {
            isDraggingRef.current = true;
          }}
          onScrollEndDrag={() => {
            isDraggingRef.current = false;
          }}
          onMomentumScrollEnd={() => {
            isDraggingRef.current = false;
          }}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <Pressable
              style={styles.cardWrap}
              onPress={() => item.productId && router.push(`/product/${item.id}`)}
            >
              <View style={styles.card}>
                <View style={styles.imageFill}>
                  <ProductImage
                    uri={item.image}
                    style={styles.productImage}
                    resizeMode="cover"
                    placeholderSize={62}
                    placeholderColor={colors.brandBrown}
                  />
                </View>

                <LinearGradient
                  colors={gradients.carouselOverlay}
                  locations={[0, 0.42, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.overlay}
                >
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>{item.rankLabel}</Text>
                  </View>

                  <Text style={styles.productTitle} numberOfLines={2}>
                    {item.name}
                  </Text>

                  <View style={styles.bottomRow}>
                    <Text style={styles.price}>{item.price}</Text>
                    <Button
                      title="Comprar"
                      variant="primary"
                      size="sm"
                      borderRadius={12}
                      onPress={(event) => handleBuy(item, event)}
                    />
                  </View>
                </LinearGradient>
              </View>
            </Pressable>
          )}
        />

        {products.length > 1 && (
          <>
            <Button
              icon="chevronLeft"
              variant="neutral"
              size="xs"
              accessibilityLabel="Produto anterior"
              onPress={() => scrollToIndex(activeIndex - 1)}
              style={[styles.navArrow, styles.navArrowLeft]}
            />
            <Button
              icon="chevronRight"
              variant="neutral"
              size="xs"
              accessibilityLabel="Próximo produto"
              onPress={() => scrollToIndex(activeIndex + 1)}
              style={[styles.navArrow, styles.navArrowRight]}
            />
          </>
        )}
      </View>

      {products.length > 1 && (
        <View style={styles.dotsRow}>
          {products.map((item, idx) => (
            <AnimatedDot
              key={item.id}
              active={idx === activeIndex}
              onPress={() => scrollToIndex(idx)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  carouselRow: { position: 'relative', height: 224, justifyContent: 'center' },
  listContent: { paddingHorizontal: SIDE_PADDING, gap: CARD_GAP, alignItems: 'center' },
  cardWrap: { width: CARD_WIDTH, height: 216 },
  card: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderPink,
    backgroundColor: colors.pinkSoft,
    overflow: 'hidden',
    shadowColor: colors.brownDark,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  imageFill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.pinkSoft,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 4,
  },
  rankBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandBrown,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 2,
  },
  rankText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  productTitle: {
    color: colors.white,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '800',
  },
  bottomRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { color: colors.white, fontSize: 19, fontWeight: '900' },
  navArrow: {
    position: 'absolute',
    zIndex: 5,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  navArrowLeft: { left: 10 },
  navArrowRight: { right: 10 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  dot: { height: 7, borderRadius: 4 },
});
