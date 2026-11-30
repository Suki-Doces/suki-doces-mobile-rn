import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  Alert,
  Animated,
  Easing,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { ProductImage } from '@/components/ui/ProductImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { radius, surfaces, typography } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import { formatDateTimeBR } from '@/lib/formatters';
import { canCancelOrder, orderService, type Order } from '@/services/orderService';
import { formatBRL } from '@/services/productService';

const POLLING_MS = 20000;

const STATUS_LABEL: Record<string, { text: string; color: string; background: string }> = {
  pendente: { text: 'Pendente', color: '#8a5a00', background: '#fff1d6' },
  pago: { text: 'Pago', color: '#1d5b3a', background: '#e3f5ea' },
  enviado: { text: 'Enviado', color: '#1c4b8f', background: '#e3edfb' },
  entregue: { text: 'Entregue', color: '#3d2a6e', background: '#ece6fa' },
  cancelado: { text: 'Cancelado', color: '#9b1c1c', background: '#fde2e2' },
};

const PAYMENT_LABEL: Record<string, string> = {
  pix: 'PIX',
  cartao: 'Cartão de Crédito',
  boleto: 'Boleto Bancário',
};

const ORIGIN_LABEL: Record<string, string> = {
  mobile: 'Aplicativo mobile',
  web: 'Site Suki Doces',
};

function HighlightedOrderWrapper({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const drop1 = useRef(new Animated.Value(0)).current;
  const drop2 = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) return;

    cardScale.setValue(0.96);
    Animated.spring(cardScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 180,
    }).start();

    const makeWave = (anim: Animated.Value, delayMs: number) =>
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.timing(anim, {
          toValue: 1,
          duration: 1250,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]);

    const rippleLoop = Animated.loop(
      Animated.parallel([makeWave(drop1, 0), makeWave(drop2, 420)]),
      { iterations: 3 },
    );

    rippleLoop.start();
    return () => rippleLoop.stop();
  }, [active, drop1, drop2, cardScale]);

  if (!active) {
    return <View>{children}</View>;
  }

  const waveStyle = (anim: Animated.Value) => ({
    opacity: anim.interpolate({
      inputRange: [0, 0.12, 1],
      outputRange: [0, 0.72, 0],
    }),
    transform: [
      {
        scaleX: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.99, 1.075],
        }),
      },
      {
        scaleY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.99, 1.13],
        }),
      },
    ],
  });

  return (
    <View style={styles.highlightContainer}>
      <Animated.View pointerEvents="none" style={[styles.dropRing, waveStyle(drop1)]} />
      <Animated.View pointerEvents="none" style={[styles.dropRing, waveStyle(drop2)]} />
      <Animated.View style={{ transform: [{ scale: cardScale }] }}>{children}</Animated.View>
    </View>
  );
}

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { highlightOrderId } = useLocalSearchParams<{ highlightOrderId?: string }>();
  const { isLoggedIn, restored } = useSession();

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [activeHighlightId, setActiveHighlightId] = useState<number | null>(() => {
    const parsed = Number(highlightOrderId);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  });

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyOrder, setBusyOrder] = useState<number | null>(null);
  const [error, setError] = useState('');
  const loadedOnceRef = useRef(false);

  useEffect(() => {
    const parsed = Number(highlightOrderId);
    if (Number.isFinite(parsed) && parsed > 0) {
      setActiveHighlightId(parsed);
      const timer = setTimeout(() => {
        setActiveHighlightId((curr) => (curr === parsed ? null : curr));
      }, 6500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [highlightOrderId]);

  const selectedOrder =
    selectedOrderId !== null
      ? (orders.find((o) => o.id_pedido === selectedOrderId) ?? null)
      : null;

  const load = useCallback(async () => {
    try {
      setOrders(await orderService.myOrders());
      setError('');
      loadedOnceRef.current = true;
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!isLoggedIn) {
        loadedOnceRef.current = false;
        return;
      }
      setLoading(true);
      load().finally(() => setLoading(false));
      const timer = setInterval(load, POLLING_MS);
      return () => clearInterval(timer);
    }, [isLoggedIn, load]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function act(order: Order, action: 'cancel' | 'pay') {
    setBusyOrder(order.id_pedido);
    try {
      if (action === 'cancel') {
        await orderService.cancel(order.id_pedido);
        setCancelTarget(null);
      } else {
        await orderService.pay(order.id_pedido);
      }
      await load();
    } catch (err) {
      setCancelTarget(null);
      Alert.alert('Não foi possível concluir', (err as Error).message);
    } finally {
      setBusyOrder(null);
    }
  }

  if (!restored || (isLoggedIn && loading && !loadedOnceRef.current)) {
    return <LoadingState variant="orders" />;
  }

  if (!isLoggedIn) {
    return (
      <Screen safeTop={false} contentContainerStyle={styles.content}>
        <View style={[surfaces.card, styles.emptyCard]}>
          <Icon name="orders" size={44} color={colors.muted} />
          <Text style={typography.sectionTitle}>Entre na sua conta</Text>
          <Text style={[typography.body, styles.centerText]}>
            Acompanhe os pedidos feitos no app e no site em um só lugar.
          </Text>
          <Button
            title="Entrar / Cadastrar"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.push('/login')}
          />
        </View>
      </Screen>
    );
  }

  const renderUnifiedModal = () => {
    const isVisible = !!selectedOrder || !!cancelTarget;
    if (!isVisible) return null;

    // 1. Quando há um pedido em confirmação de cancelamento, exibe SOMENTE o diálogo centralizado
    // ocupando a tela inteira de forma limpa, sem dividir a tela com a sheet de detalhes.
    if (cancelTarget) {
      const isCancelling = busyOrder === cancelTarget.id_pedido;

      return (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => {
            if (!isCancelling) setCancelTarget(null);
          }}
        >
          <View style={styles.confirmOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              disabled={isCancelling}
              onPress={() => setCancelTarget(null)}
            />
            <View style={styles.confirmCard}>
              <View style={styles.confirmIconCircle}>
                <Icon name="receiptCancel" size={28} color={colors.danger} />
              </View>

              <Text style={styles.confirmTitle}>
                Cancelar pedido #{String(cancelTarget.id_pedido).padStart(4, '0')}?
              </Text>

              <Text style={styles.confirmBody}>
                Essa ação não pode ser desfeita. O cancelamento é permitido em até 2 horas após a
                compra e os produtos retornam ao estoque.
              </Text>

              <View style={styles.confirmActions}>
                <View style={styles.confirmBtnSlot}>
                  <Button
                    title="Voltar"
                    variant="neutral"
                    size="md"
                    fullWidth
                    disabled={isCancelling}
                    onPress={() => setCancelTarget(null)}
                  />
                </View>
                <View style={styles.confirmBtnSlot}>
                  <Button
                    title="Cancelar"
                    variant="danger"
                    size="md"
                    fullWidth
                    loading={isCancelling}
                    onPress={() => void act(cancelTarget, 'cancel')}
                  />
                </View>
              </View>
            </View>
          </View>
        </Modal>
      );
    }

    // 2. Detalhes completos do pedido selecionado
    if (!selectedOrder) return null;

    const status = STATUS_LABEL[selectedOrder.status] ?? STATUS_LABEL.pendente;
    const dt = formatDateTimeBR(selectedOrder.data_pedido);
    const items = selectedOrder.itens_pedido ?? [];
    const itemsSubtotal =
      Math.round(
        items.reduce((sum, it) => sum + Number(it.preco_unitario) * Number(it.quantidade), 0) * 100,
      ) / 100;
    const shippingVal = Number(selectedOrder.valor_frete ?? 0);
    const totalVal = Number(selectedOrder.valor_total ?? 0);
    const discountVal = Math.max(
      0,
      Math.round((itemsSubtotal + shippingVal - totalVal) * 100) / 100,
    );
    const busy = busyOrder === selectedOrder.id_pedido;
    const cancellable = canCancelOrder(selectedOrder);
    const paymentName =
      PAYMENT_LABEL[selectedOrder.metodo_pagamento ?? ''] ??
      selectedOrder.metodo_pagamento ??
      'Não informado';
    const originName = selectedOrder.origem
      ? (ORIGIN_LABEL[selectedOrder.origem] ?? selectedOrder.origem)
      : 'Não informado';

    return (
      <Modal
        visible
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setSelectedOrderId(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedOrderId(null)}
          />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={styles.modalTitleCol}>
                <Text style={typography.pageTitle}>
                  Pedido #{String(selectedOrder.id_pedido).padStart(4, '0')}
                </Text>
                <Text
                  style={[
                    styles.badge,
                    styles.modalStatusBadge,
                    { color: status.color, backgroundColor: status.background },
                  ]}
                >
                  {status.text}
                </Text>
              </View>
              <Button
                icon="close"
                iconSize={22}
                variant="neutral"
                size="md"
                accessibilityLabel="Fechar detalhes do pedido"
                onPress={() => setSelectedOrderId(null)}
              />
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
            >
              <View style={styles.detailBox}>
                <SectionTitle title="Informações do Pedido" />
                <DetailRow label="Data" value={dt.date} />
                <DetailRow label="Horário" value={dt.time} />
                <DetailRow label="Forma de pagamento" value={paymentName} />
                <DetailRow label="Origem" value={originName} />
                {selectedOrder.id_cupom ? (
                  <DetailRow label="Cupom" value={`Aplicado (#${selectedOrder.id_cupom})`} />
                ) : null}
              </View>

              <View style={styles.detailBox}>
                <SectionTitle title={`Itens (${items.length})`} />
                {items.length === 0 ? (
                  <Text style={typography.caption}>Nenhum item detalhado disponível.</Text>
                ) : (
                  items.map((item) => {
                    const lineSubtotal = Number(item.preco_unitario) * Number(item.quantidade);
                    return (
                      <Pressable
                        key={item.id_item}
                        style={styles.detailItemRow}
                        onPress={() => {
                          setSelectedOrderId(null);
                          router.push(`/product/${item.id_produto}`);
                        }}
                      >
                        <View style={styles.detailItemThumb}>
                          <ProductImage
                            uri={item.produtos?.imagem}
                            style={styles.detailItemImg}
                            resizeMode="cover"
                            placeholderSize={26}
                          />
                        </View>
                        <View style={styles.detailItemInfo}>
                          <Text style={typography.cardTitle} numberOfLines={2}>
                            {item.produtos?.nome ?? `Produto #${item.id_produto}`}
                          </Text>
                          <Text style={typography.caption}>
                            {item.quantidade}x {formatBRL(Number(item.preco_unitario))}
                          </Text>
                        </View>
                        <Text style={styles.detailItemSubtotal}>{formatBRL(lineSubtotal)}</Text>
                      </Pressable>
                    );
                  })
                )}
              </View>

              <View style={styles.detailBox}>
                <SectionTitle title="Resumo Financeiro" />
                <DetailRow label="Subtotal dos produtos" value={formatBRL(itemsSubtotal)} />
                {discountVal > 0 ? (
                  <DetailRow
                    label="Desconto"
                    value={`- ${formatBRL(discountVal)}`}
                    valueColor={colors.greenDark}
                  />
                ) : null}
                <DetailRow
                  label="Frete"
                  value={shippingVal > 0 ? formatBRL(shippingVal) : 'Grátis'}
                />
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total do pedido</Text>
                  <Text style={styles.totalValue}>{formatBRL(totalVal)}</Text>
                </View>
              </View>

              {!cancellable &&
              selectedOrder.status !== 'cancelado' &&
              selectedOrder.status !== 'entregue' ? (
                <Text style={styles.cancelNote}>
                  O prazo de 2 horas para cancelamento pelo aplicativo já foi encerrado. Caso
                  precise de ajuda, fale conosco.
                </Text>
              ) : null}
            </ScrollView>

            {selectedOrder.status === 'pendente' || cancellable ? (
              <View style={styles.modalFooter}>
                {cancellable ? (
                  <View style={styles.confirmBtnSlot}>
                    <Button
                      title="Cancelar"
                      variant="danger"
                      size="lg"
                      fullWidth
                      disabled={busy}
                      onPress={() => setCancelTarget(selectedOrder)}
                    />
                  </View>
                ) : null}
                {selectedOrder.status === 'pendente' ? (
                  <View style={styles.confirmBtnSlot}>
                    <Button
                      title="Pagar"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={busy}
                      onPress={() => void act(selectedOrder, 'pay')}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <Screen
      safeTop={false}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.pink} />
      }
    >
      <Text style={typography.pageSubtitle}>
        Pedidos feitos no app e no site aparecem sincronizados aqui. Toque em um pedido para ver os
        detalhes.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!error && orders.length === 0 ? (
        <View style={[surfaces.card, styles.emptyCard]}>
          <Icon name="receipt" size={44} color={colors.muted} />
          <Text style={typography.sectionTitle}>Nenhum pedido ainda</Text>
          <Text style={[typography.body, styles.centerText]}>
            Quando você fizer sua primeira compra, ela aparecerá aqui.
          </Text>
          <Button
            title="Explorar catálogo"
            variant="primary"
            size="md"
            onPress={() => router.replace('/(tabs)/catalog')}
          />
        </View>
      ) : null}

      {orders.map((order) => {
        const status = STATUS_LABEL[order.status] ?? STATUS_LABEL.pendente;
        const busy = busyOrder === order.id_pedido;
        const cancellable = canCancelOrder(order);
        const shippingVal = Number(order.valor_frete ?? 0);
        const dt = formatDateTimeBR(order.data_pedido);
        const isHighlighted = activeHighlightId === order.id_pedido;
        const hasCardActions = order.status === 'pendente' || cancellable;

        return (
          <HighlightedOrderWrapper key={order.id_pedido} active={isHighlighted}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver detalhes do pedido ${order.id_pedido}`}
              onPress={() => setSelectedOrderId(order.id_pedido)}
              style={({ pressed }) => [
                surfaces.card,
                styles.card,
                isHighlighted && styles.cardHighlighted,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.orderIdRow}>
                  <Text style={styles.orderId}>
                    #{String(order.id_pedido).padStart(4, '0')}
                  </Text>
                  {isHighlighted ? (
                    <View style={styles.newOrderBadge}>
                      <Text style={styles.newOrderBadgeText}>Novo</Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  style={[
                    styles.badge,
                    { color: status.color, backgroundColor: status.background },
                  ]}
                >
                  {status.text}
                </Text>
              </View>

              <Text style={typography.caption}>
                {dt.date} {dt.time} ·{' '}
                {PAYMENT_LABEL[order.metodo_pagamento ?? ''] ?? order.metodo_pagamento ?? '—'}
                {order.origem ? ` · feito no ${order.origem === 'mobile' ? 'app' : 'site'}` : ''}
              </Text>

              {(order.itens_pedido ?? []).map((item) => (
                <Text key={item.id_item} style={typography.body} numberOfLines={1}>
                  {item.quantidade}x {item.produtos?.nome ?? `Produto #${item.id_produto}`}
                </Text>
              ))}

              <Text style={typography.caption}>
                Frete: {shippingVal > 0 ? formatBRL(shippingVal) : 'Grátis'}
              </Text>

              <View style={styles.cardSummaryRow}>
                <Text style={styles.total}>{formatBRL(Number(order.valor_total))}</Text>

                <View style={styles.detailsHint}>
                  <Text style={styles.detailsHintText}>Detalhes</Text>
                  <Icon name="chevronRight" size={14} color={colors.brandBrown} />
                </View>
              </View>

              {hasCardActions ? (
                <View style={styles.cardActionsRow}>
                  {cancellable ? (
                    <View style={styles.confirmBtnSlot}>
                      <Button
                        title="Cancelar"
                        variant="danger"
                        size="sm"
                        fullWidth
                        disabled={busy}
                        onPress={() => setCancelTarget(order)}
                      />
                    </View>
                  ) : null}
                  {order.status === 'pendente' ? (
                    <View style={styles.confirmBtnSlot}>
                      <Button
                        title="Pagar"
                        variant="primary"
                        size="sm"
                        fullWidth
                        disabled={busy}
                        onPress={() => void act(order, 'pay')}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          </HighlightedOrderWrapper>
        );
      })}

      {renderUnifiedModal()}
    </Screen>
  );
}

function DetailRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 10, gap: 14 },
  emptyCard: { alignItems: 'center', gap: 10, padding: 24 },
  centerText: { textAlign: 'center' },
  error: {
    color: colors.danger,
    backgroundColor: colors.dangerBg,
    padding: 12,
    borderRadius: 12,
    fontWeight: '600',
  },
  highlightContainer: {
    position: 'relative',
  },
  dropRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.lg + 2,
    borderWidth: 2.5,
    borderColor: colors.pink,
    backgroundColor: 'rgba(233, 34, 144, 0.08)',
  },
  card: {
    gap: 6,
    overflow: 'hidden',
  },
  cardHighlighted: {
    borderColor: colors.pink,
    borderWidth: 1.8,
    backgroundColor: '#fff8fc',
  },
  cardPressed: { opacity: 0.94, transform: [{ scale: 0.99 }] },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  orderIdRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  orderId: { fontSize: 16, fontWeight: '800', color: colors.brownDark },
  newOrderBadge: {
    backgroundColor: colors.pink,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  newOrderBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 12,
    fontWeight: '700',
  },
  cardSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  total: { fontSize: 17, fontWeight: '800', color: colors.brownDark },
  detailsHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailsHintText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brandBrown,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(32, 22, 19, 0.44)',
  },
  modalSheet: {
    maxHeight: '88%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitleCol: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },
  modalStatusBadge: {
    alignSelf: 'flex-start',
  },
  modalScroll: {
    gap: 12,
    paddingBottom: 8,
  },
  detailBox: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderPink,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: {
    fontSize: 13.5,
    color: colors.muted,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.brownDark,
    textAlign: 'right',
    flexShrink: 1,
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
  detailItemThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  detailItemImg: {
    width: '100%',
    height: '100%',
  },
  detailItemInfo: {
    flex: 1,
    gap: 2,
  },
  detailItemSubtotal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brandBrown,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderPink,
    marginVertical: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brownDark,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.pink,
  },
  cancelNote: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(32, 22, 19, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.borderPink,
    shadowColor: colors.brownDark,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  confirmIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brownDark,
    textAlign: 'center',
  },
  confirmBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text,
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  confirmBtnSlot: {
    flex: 1,
  },
});
