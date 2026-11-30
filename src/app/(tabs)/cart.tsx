import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { Button, StepperPill } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProductImage } from '@/components/ui/ProductImage';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { useCart } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { cartStore } from '@/services/cartStore';
import { formatBRL } from '@/services/productService';

export default function CartScreen() {
  const router = useRouter();
  const { isLoggedIn, restored } = useSession();
  const cart = useCart();

  const [loading, setLoading] = useState(false);
  const [busyItem, setBusyItem] = useState<number | null>(null);
  const [error, setError] = useState('');
  const loadedOnceRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!restored) return;
      setLoading(true);
      cartStore
        .refresh()
        .then(() => {
          setError('');
          loadedOnceRef.current = true;
        })
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false));
    }, [restored, isLoggedIn]),
  );

  async function changeQuantity(itemId: number, quantity: number, maxStock?: number) {
    if (maxStock !== undefined && quantity > maxStock) {
      Alert.alert('Estoque limitado', `Temos apenas ${maxStock} unidade(s) disponíveis.`);
      return;
    }
    setBusyItem(itemId);
    setError('');
    try {
      if (quantity <= 0) await cartStore.remove(itemId);
      else await cartStore.setQuantity(itemId, quantity);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyItem(null);
    }
  }

  function confirmClear() {
    Alert.alert('Limpar carrinho', 'Deseja remover todos os itens do carrinho?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Limpar',
        style: 'destructive',
        onPress: () => {
          cartStore.clear().catch((err: Error) => setError(err.message));
        },
      },
    ]);
  }

  if (!restored || (loading && !loadedOnceRef.current && cart.items.length === 0)) {
    return <LoadingState variant="cart" safeTop />;
  }

  const shippingLabel = !cart.shippingCalculated
    ? 'A calcular no checkout'
    : cart.freeShipping || cart.shipping === 0
      ? 'Grátis'
      : formatBRL(cart.shipping);

  return (
    <Screen contentContainerStyle={styles.content}>
      <PageHeader
        title="Carrinho"
        right={
          cart.items.length > 0 ? (
            <Button title="Limpar" icon="trash" variant="danger" size="xs" onPress={confirmClear} />
          ) : undefined
        }
      />

      {cart.items.length === 0 ? (
        <View style={[surfaces.card, styles.emptyCard]}>
          <Icon name="cartEmpty" size={48} color={colors.muted} />
          <Text style={typography.sectionTitle}>Seu carrinho está vazio</Text>
          <Text style={[typography.body, styles.centerText]}>
            Explore nossos doces artesanais e adicione seus favoritos.
          </Text>
          <Button
            title="Ver catálogo"
            icon="products"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.push('/(tabs)/catalog')}
          />
        </View>
      ) : null}

      {cart.items.map((line) => {
        const atStockLimit =
          typeof line.product.stock === 'number' && line.quantity >= line.product.stock;

        return (
          <View key={line.id} style={[surfaces.card, styles.card]}>
            {/* 1ª Coluna: Foto do produto + Pílula de contagem logo embaixo */}
            <View style={styles.leftCol}>
              <Pressable
                style={styles.thumb}
                onPress={() => router.push(`/product/${line.productId}`)}
              >
                <ProductImage
                  uri={line.product.image}
                  style={styles.thumbImg}
                  resizeMode="cover"
                  placeholderSize={38}
                />
              </Pressable>

              <StepperPill
                value={line.quantity}
                size="xs"
                fullWidth
                disableDecrement={busyItem === line.id}
                disableIncrement={busyItem === line.id || atStockLimit}
                decrementLabel={`Diminuir ${line.product.name}`}
                incrementLabel={`Aumentar ${line.product.name}`}
                onDecrement={() => changeQuantity(line.id, line.quantity - 1, line.product.stock)}
                onIncrement={() => changeQuantity(line.id, line.quantity + 1, line.product.stock)}
              />
            </View>

            {/* 2ª Coluna: Nome, Preço unitário, Estoque (linhas separadas) e Total + Excluir */}
            <View style={styles.cardBody}>
              <View style={styles.infoBlock}>
                <Pressable onPress={() => router.push(`/product/${line.productId}`)}>
                  <Text style={typography.cardTitle} numberOfLines={2}>
                    {line.product.name}
                  </Text>
                </Pressable>

                <View style={styles.metaLines}>
                  <Text style={typography.caption}>Unitário: {line.product.price}</Text>
                  {typeof line.product.stock === 'number' ? (
                    <Text style={typography.caption}>Estoque: {line.product.stock}</Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.bottomRow}>
                <Text
                  style={styles.lineTotal}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {formatBRL(line.total)}
                </Text>

                <Button
                  icon="trash"
                  variant="danger"
                  size="sm"
                  disabled={busyItem === line.id}
                  accessibilityLabel={`Remover ${line.product.name}`}
                  onPress={() => changeQuantity(line.id, 0)}
                />
              </View>
            </View>
          </View>
        );
      })}

      {cart.items.length > 0 ? (
        <>
          <View style={[surfaces.card, styles.summaryCard]}>
            <SummaryRow label="Subtotal" value={formatBRL(cart.subtotal)} />
            <SummaryRow label="Frete estimado" value={shippingLabel} />
            <View style={styles.divider} />
            <SummaryRow
              label={cart.shippingCalculated ? 'Total estimado' : 'Subtotal'}
              value={formatBRL(cart.shippingCalculated ? cart.total : cart.subtotal)}
              strong
            />
            {!isLoggedIn ? (
              <Text style={typography.caption}>
                Ao entrar na sua conta, estes itens serão sincronizados automaticamente.
              </Text>
            ) : !cart.shippingCalculated ? (
              <Text style={typography.caption}>
                Informe sua cidade e estado (UF) no checkout para calcular o frete exato e aplicar
                cupons.
              </Text>
            ) : null}
          </View>

          {error ? <Text style={styles.errorBox}>{error}</Text> : null}

          <Button
            title={isLoggedIn ? 'Ir para o checkout' : 'Entrar para finalizar compra'}
            icon="receiptCheck"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => {
              if (isLoggedIn) {
                router.push('/checkout');
              } else {
                router.push({ pathname: '/login', params: { redirect: '/checkout' } });
              }
            }}
          />
        </>
      ) : error ? (
        <Text style={styles.errorBox}>{error}</Text>
      ) : null}
    </Screen>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, strong && styles.summaryStrong]}>{label}</Text>
      <Text style={[styles.summaryValue, strong && styles.summaryStrong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 12 },
  emptyCard: { alignItems: 'center', gap: 10, padding: 24 },
  centerText: { textAlign: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    padding: 10,
    overflow: 'hidden',
  },
  leftCol: {
    width: 96,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  thumb: {
    width: 96,
    height: 96,
    borderRadius: 12,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  cardBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'space-between',
    gap: 8,
  },
  infoBlock: {
    gap: 4,
  },
  metaLines: {
    gap: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  lineTotal: {
    flex: 1,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '800',
    color: colors.pink,
  },
  summaryCard: { gap: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { color: colors.text, fontSize: 14 },
  summaryValue: { color: colors.brownDark, fontWeight: '700', fontSize: 14 },
  summaryStrong: { fontSize: 17, fontWeight: '800', color: colors.brownDark },
  divider: { height: 1, backgroundColor: colors.borderPink, marginVertical: 4 },
  errorBox: {
    color: colors.danger,
    fontWeight: '600',
    backgroundColor: colors.dangerBg,
    padding: 12,
    borderRadius: 12,
    textAlign: 'center',
  },
});
