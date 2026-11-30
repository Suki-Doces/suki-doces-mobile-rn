import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  type GestureResponderEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, StepperPill } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { ProductImage } from '@/components/ui/ProductImage';
import { colors } from '@/constants/colors';
import { typography } from '@/constants/theme';
import { useCart } from '@/hooks/useCart';
import type { ProductItem } from '@/interfaces/home';
import { cartAnimation, type Point } from '@/services/cartAnimation';
import { cartStore } from '@/services/cartStore';
import { productService } from '@/services/productService';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const cart = useCart();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const scrollRef = useRef<ScrollView>(null);
  const cartBtnRef = useRef<View>(null);
  const cartBtnTarget = useRef<Point | null>(null);
  const cartBounceAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  const measureCartButton = useCallback(() => {
    cartBtnRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        cartBtnTarget.current = { x: x + width / 2, y: y + height / 2 };
      }
    });
  }, []);

  useEffect(() => {
    return cartAnimation.subscribePulse(() => {
      cartBounceAnim.setValue(1);
      Animated.sequence([
        Animated.spring(cartBounceAnim, {
          toValue: 1.25,
          useNativeDriver: true,
          speed: 45,
          bounciness: 14,
        }),
        Animated.spring(cartBounceAnim, {
          toValue: 1,
          useNativeDriver: true,
          speed: 28,
          bounciness: 10,
        }),
      ]).start();
    });
  }, [cartBounceAnim]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (!id) return;
        const item = await productService.getById(id);
        if (active) setProduct(item);
      } catch {
        if (active) setProduct(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const maxStock = product?.stock ?? 99;
  const outOfStock = (product?.stock ?? 0) <= 0;

  const handleAdd = async (event: GestureResponderEvent) => {
    if (!product?.productId) return;

    const { pageX, pageY } = event.nativeEvent;
    measureCartButton();
    cartAnimation.fly({
      startX: pageX,
      startY: pageY,
      image: product.image,
      quantity,
      target: cartBtnTarget.current,
    });

    setAdding(true);
    try {
      await cartStore.add(
        {
          productId: product.productId,
          name: product.name,
          priceValue: product.priceValue,
          image: product.image,
          stock: product.stock,
        },
        quantity,
      );
    } catch (err) {
      Alert.alert(
        'Erro',
        (err as Error).message || 'Não foi possível adicionar este item ao carrinho.',
      );
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <LoadingState variant="product" message="Carregando produto..." />;
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Icon name="searchEmpty" size={52} color={colors.muted} />
        <Text style={typography.sectionTitle}>Produto não encontrado</Text>
        <Button title="Voltar" icon="back" variant="neutral" size="md" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        icon="back"
        variant="neutral"
        size="md"
        accessibilityLabel="Voltar"
        onPress={() => router.back()}
        style={[styles.floatingBack, { top: insets.top + 10 }]}
      />

      <Animated.View
        ref={cartBtnRef}
        collapsable={false}
        onLayout={measureCartButton}
        style={[
          styles.floatingCartWrap,
          { top: insets.top + 10, transform: [{ scale: cartBounceAnim }] },
        ]}
      >
        <Button
          icon="cart"
          variant="neutral"
          size="md"
          accessibilityLabel="Ir para o carrinho"
          onPress={() => router.push('/(tabs)/cart')}
        />
        {cart.itemCount > 0 ? (
          <View pointerEvents="none" style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>
              {cart.itemCount > 99 ? '99+' : cart.itemCount}
            </Text>
          </View>
        ) : null}
      </Animated.View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <ProductImage
            uri={product.image}
            style={styles.heroImg}
            resizeMode="cover"
            placeholderSize={72}
          />
        </View>

        <View style={styles.sheet}>
          {!!product.category && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{product.category}</Text>
            </View>
          )}
          <Text style={typography.pageTitle}>{product.name}</Text>
          <Text style={styles.price}>{product.price}</Text>
          <Text style={typography.caption}>
            {outOfStock ? 'Indisponível no momento' : `${product.stock} em estoque`}
          </Text>
          <Text style={[typography.body, styles.description]}>
            {product.description || 'Doce artesanal preparado com ingredientes selecionados.'}
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.stickyBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <StepperPill
          value={quantity}
          size="md"
          disableDecrement={outOfStock || quantity <= 1}
          disableIncrement={outOfStock || quantity >= maxStock}
          onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
          onIncrement={() => setQuantity((q) => Math.min(maxStock, q + 1))}
        />

        <Button
          title={outOfStock ? 'Esgotado' : 'Adicionar'}
          icon={outOfStock ? undefined : 'cartAdd'}
          variant={outOfStock ? 'neutral' : 'primary'}
          size="lg"
          loading={adding}
          disabled={outOfStock}
          onPress={handleAdd}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  floatingBack: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  floatingCartWrap: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 19,
    height: 19,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: colors.pink,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: { paddingBottom: 112 },
  hero: {
    height: 320,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImg: { width: '100%', height: '100%' },
  sheet: {
    marginTop: -24,
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.brandBrown,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  price: { fontSize: 24, fontWeight: '800', color: colors.pink },
  description: { marginTop: 6 },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
});
