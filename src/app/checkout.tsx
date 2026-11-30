import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { useCart } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { cartStore } from '@/services/cartStore';
import {
  newIdempotencyKey,
  orderService,
  type CouponPreview,
  type PaymentMethod,
} from '@/services/orderService';
import { formatBRL } from '@/services/productService';
import {
  BRAZILIAN_STATES,
  SHIPPING_ZONE_LABEL,
  shippingService,
  type ShippingQuoteResponse,
} from '@/services/shippingService';
import { extractMainAddress, userService } from '@/services/userService';
import type { IconName } from '@/types/icon';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; hint: string; icon: IconName }[] = [
  { id: 'pix', label: 'Pix', hint: 'Aprovação imediata', icon: 'pix' },
  { id: 'cartao', label: 'Cartão de Crédito', hint: 'Aprovação imediata', icon: 'card' },
  { id: 'boleto', label: 'Boleto Bancário', hint: 'Fica pendente até o pagamento', icon: 'boleto' },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isLoggedIn, restored } = useSession();
  const cart = useCart();

  const scrollRef = useRef<ScrollView>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  const [loadingProfile, setLoadingProfile] = useState(true);

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('SP');
  const [saveAddress, setSaveAddress] = useState(true);

  const [lookingUpCep, setLookingUpCep] = useState(false);
  const [quotingShipping, setQuotingShipping] = useState(false);
  const [shippingQuote, setShippingQuote] = useState<ShippingQuoteResponse | null>(null);
  const [shippingError, setShippingError] = useState('');

  const [payment, setPayment] = useState<PaymentMethod>('pix');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [couponMessage, setCouponMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!restored) return;
    if (!isLoggedIn || user?.nivel === 'admin') {
      setLoadingProfile(false);
      return;
    }
    userService
      .getProfile()
      .then((profile) => {
        const main = extractMainAddress(profile.enderecos);
        if (main) {
          setCep(main.cep ?? '');
          setStreet(main.logradouro ?? '');
          setNumber(main.numero ?? '');
          setComplement(main.complemento ?? '');
          setNeighborhood(main.bairro ?? '');
          setCity(main.cidade ?? '');
          if (main.estado) setStateUf(main.estado);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoadingProfile(false));
  }, [isLoggedIn, restored, user?.nivel]);

  useEffect(() => {
    const uf = stateUf.trim().toUpperCase();
    const isValidUf = (BRAZILIAN_STATES as readonly string[]).includes(uf);
    const hasRequiredCity = uf !== 'SP' || city.trim().length > 0;

    if (!isValidUf || !hasRequiredCity || cart.subtotal <= 0) {
      setShippingQuote(null);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setQuotingShipping(true);
      setShippingError('');
      try {
        const quote = await shippingService.quote(cart.subtotal, uf, city.trim());
        if (!cancelled) setShippingQuote(quote);
      } catch (err) {
        if (!cancelled) {
          setShippingQuote(null);
          setShippingError((err as Error).message);
        }
      } finally {
        if (!cancelled) setQuotingShipping(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cart.subtotal, stateUf, city]);

  const handleCepChange = async (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    const masked = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
    setCep(masked);

    if (digits.length === 8) {
      setLookingUpCep(true);
      const found = await shippingService.lookupCep(digits);
      setLookingUpCep(false);
      if (found) {
        setStreet(found.logradouro || street);
        setNeighborhood(found.bairro || neighborhood);
        setCity(found.localidade || city);
        if (found.uf) setStateUf(found.uf.toUpperCase());
      }
    }
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponMessage('');
    try {
      const preview = await orderService.validateCoupon(code, cart.subtotal);
      setCoupon(preview);
      setCouponMessage(`Cupom ${preview.codigo} aplicado: -${formatBRL(preview.valor_desconto)}`);
      idempotencyKeyRef.current = null;
    } catch (err) {
      setCoupon(null);
      setCouponMessage((err as Error).message || 'Cupom inválido ou expirado.');
    }
  };

  const canProceedStep1 = () => {
    const uf = stateUf.trim().toUpperCase();
    if (!(BRAZILIAN_STATES as readonly string[]).includes(uf)) {
      Alert.alert('UF inválida', 'Informe uma sigla de estado brasileira válida (ex.: SP).');
      return false;
    }
    if (!city.trim()) {
      Alert.alert('Cidade obrigatória', 'Informe a cidade de entrega para calcular o frete.');
      return false;
    }
    if (!street.trim() || !number.trim()) {
      Alert.alert('Endereço incompleto', 'Preencha o logradouro e o número para entrega.');
      return false;
    }
    if (!shippingQuote) {
      Alert.alert('Frete pendente', shippingError || 'Aguarde o cálculo do frete para continuar.');
      return false;
    }
    return true;
  };

  const handleConfirm = async () => {
    if (cart.items.length === 0 || submitting || !shippingQuote) return;
    setSubmitting(true);
    idempotencyKeyRef.current ??= newIdempotencyKey();

    try {
      if (saveAddress) {
        await userService
          .updateProfile({
            enderecos: [
              {
                cep: cep.replace(/\D/g, ''),
                logradouro: street.trim(),
                numero: number.trim(),
                complemento: complement.trim(),
                bairro: neighborhood.trim(),
                cidade: city.trim(),
                estado: stateUf.trim().toUpperCase(),
              },
            ],
          })
          .catch(() => undefined);
      }

      const order = await orderService.checkout({
        produtos: cart.items.map((line) => ({
          id_produto: line.productId,
          quantidade: line.quantity,
        })),
        metodoPagamento: payment,
        idempotencyKey: idempotencyKeyRef.current,
        enderecoEntrega: {
          estado: stateUf.trim().toUpperCase(),
          cidade: city.trim(),
        },
        codigoCupom: coupon?.codigo,
      });

      idempotencyKeyRef.current = null;
      await cartStore.clear().catch(() => undefined);

      router.replace({
        pathname: '/orders',
        params: { highlightOrderId: String(order.id_pedido) },
      });
    } catch (err) {
      Alert.alert('Erro ao finalizar', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!restored || loadingProfile) {
    return <LoadingState variant="checkout" message="Preparando checkout..." />;
  }

  if (!isLoggedIn) {
    return (
      <View style={styles.emptyBox}>
        <Text style={[typography.sectionTitle, styles.centerText]}>
          Entre na sua conta para finalizar a compra
        </Text>
        <Button
          title="Entrar / Cadastrar"
          variant="primary"
          size="lg"
          onPress={() => router.replace('/login')}
        />
      </View>
    );
  }

  if (user?.nivel === 'admin') {
    return (
      <View style={styles.emptyBox}>
        <Icon name="security" size={52} color={colors.brandBrown} />
        <Text style={[typography.sectionTitle, styles.centerText]}>
          Conta de administrador
        </Text>
        <Text style={[typography.body, styles.centerText]}>
          Para realizar pedidos, entre com uma conta de cliente.
        </Text>
        <Button
          title="Voltar ao carrinho"
          icon="back"
          variant="brown"
          size="md"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  if (cart.items.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Icon name="cartEmpty" size={56} color={colors.muted} />
        <Text style={typography.sectionTitle}>Seu carrinho está vazio</Text>
        <Button
          title="Voltar ao catálogo"
          icon="back"
          variant="primary"
          size="md"
          onPress={() => router.replace('/(tabs)/catalog')}
        />
      </View>
    );
  }

  const discount = coupon?.valor_desconto ?? 0;
  const shippingAmount = shippingQuote?.frete ?? 0;
  const finalTotal =
    Math.round((Math.max(0, cart.subtotal - discount) + shippingAmount) * 100) / 100;
  const remainingForFreeShipping =
    shippingQuote && !shippingQuote.frete_gratis
      ? Math.max(0, shippingQuote.frete_gratis_a_partir_de - cart.subtotal)
      : 0;

  return (
    <View style={styles.container}>
      <View style={styles.stepperRow}>
        {(['Entrega', 'Pagamento', 'Revisão'] as const).map((label, idx) => {
          const current = idx + 1;
          const active = step >= current;
          return (
            <View key={label} style={styles.stepItem}>
              <View style={[styles.stepDot, active && styles.stepDotActive]}>
                <Text style={[styles.stepNum, active && styles.stepNumActive]}>{current}</Text>
              </View>
              <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{label}</Text>
            </View>
          );
        })}
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 1 && (
          <View style={[surfaces.card, styles.card]}>
            <View style={styles.cardTitleRow}>
              <Icon name="address" size={20} color={colors.pink} />
              <SectionTitle title="Endereço de entrega" />
            </View>

            <View style={styles.row}>
              <TextInput
                placeholder="CEP (00000-000)"
                placeholderTextColor={colors.muted}
                keyboardType="numeric"
                value={cep}
                onChangeText={handleCepChange}
                style={[surfaces.input, styles.input, { flex: 1 }]}
              />
              {lookingUpCep && <ActivityIndicator color={colors.pink} />}
            </View>

            <TextInput
              placeholder="Rua / Avenida *"
              placeholderTextColor={colors.muted}
              value={street}
              onChangeText={setStreet}
              style={[surfaces.input, styles.input]}
            />

            <View style={styles.row}>
              <TextInput
                placeholder="Número *"
                placeholderTextColor={colors.muted}
                value={number}
                onChangeText={setNumber}
                style={[surfaces.input, styles.input, { flex: 1 }]}
              />
              <TextInput
                placeholder="Complemento"
                placeholderTextColor={colors.muted}
                value={complement}
                onChangeText={setComplement}
                style={[surfaces.input, styles.input, { flex: 1.4 }]}
              />
            </View>

            <TextInput
              placeholder="Bairro"
              placeholderTextColor={colors.muted}
              value={neighborhood}
              onChangeText={setNeighborhood}
              style={[surfaces.input, styles.input]}
            />

            <View style={styles.row}>
              <TextInput
                placeholder="Cidade *"
                placeholderTextColor={colors.muted}
                value={city}
                onChangeText={(v) => {
                  setCity(v);
                  idempotencyKeyRef.current = null;
                }}
                style={[surfaces.input, styles.input, { flex: 2 }]}
              />
              <TextInput
                placeholder="UF *"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                maxLength={2}
                value={stateUf}
                onChangeText={(v) => {
                  setStateUf(v.toUpperCase());
                  idempotencyKeyRef.current = null;
                }}
                style={[surfaces.input, styles.input, { flex: 0.7, textAlign: 'center' }]}
              />
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: saveAddress }}
              style={styles.checkRow}
              onPress={() => setSaveAddress((prev) => !prev)}
            >
              <View style={[styles.checkbox, saveAddress && styles.checkboxActive]}>
                {saveAddress ? <Icon name="check" size={14} color={colors.white} /> : null}
              </View>
              <Text style={styles.checkLabel}>Salvar como endereço principal na minha conta</Text>
            </Pressable>

            <View style={styles.shippingBox}>
              {quotingShipping ? (
                <ActivityIndicator color={colors.pink} />
              ) : shippingQuote ? (
                <>
                  <Text style={styles.shippingTitle}>
                    Frete ({SHIPPING_ZONE_LABEL[shippingQuote.zona]}):{' '}
                    {shippingQuote.frete_gratis ? 'Grátis' : formatBRL(shippingQuote.frete)}
                  </Text>
                  {remainingForFreeShipping > 0 && (
                    <Text style={styles.shippingHint}>
                      Falta {formatBRL(remainingForFreeShipping)} em produtos para frete grátis
                      nesta região (a partir de {formatBRL(shippingQuote.frete_gratis_a_partir_de)}).
                    </Text>
                  )}
                </>
              ) : (
                <Text style={styles.shippingHint}>
                  {shippingError ||
                    'Preencha UF e Cidade para calcular o frete (origem Diadema - SP).'}
                </Text>
              )}
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={[surfaces.card, styles.card]}>
            <SectionTitle title="Forma de pagamento" />
            {PAYMENT_OPTIONS.map((opt) => {
              const selected = payment === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    setPayment(opt.id);
                    idempotencyKeyRef.current = null;
                  }}
                  style={[styles.optionRow, selected && styles.optionRowActive]}
                >
                  <Icon name={opt.icon} size={22} color={selected ? colors.pink : colors.text} />
                  <View>
                    <Text style={typography.cardTitle}>{opt.label}</Text>
                    <Text style={typography.caption}>{opt.hint}</Text>
                  </View>
                </Pressable>
              );
            })}

            <SectionTitle title="Cupom de desconto" style={{ marginTop: 8 }} />
            <View style={styles.couponRow}>
              <TextInput
                placeholder="Ex.: SUKI10"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                value={couponInput}
                onChangeText={(v) => {
                  setCouponInput(v);
                  if (coupon) {
                    setCoupon(null);
                    setCouponMessage('');
                  }
                }}
                style={[surfaces.input, styles.input, { flex: 1 }]}
              />
              <Button title="Aplicar" variant="brown" size="lg" onPress={handleApplyCoupon} />
            </View>
            {!!couponMessage && (
              <Text style={coupon ? styles.successText : styles.errorText}>{couponMessage}</Text>
            )}
          </View>
        )}

        {step === 3 && (
          <View style={[surfaces.card, styles.card]}>
            <SectionTitle title="Resumo do pedido" />

            {cart.items.map((line) => (
              <View key={line.id} style={styles.summaryItemRow}>
                <Text style={styles.summaryLine} numberOfLines={1}>
                  {line.quantity}x {line.product.name}
                </Text>
                <Text style={styles.summaryVal}>{formatBRL(line.total)}</Text>
              </View>
            ))}

            <View style={styles.divider} />

            <Text style={styles.summaryLine}>
              Entrega: {street}, {number}
              {complement ? ` (${complement})` : ''} — {city}/{stateUf.toUpperCase()}
            </Text>
            <Text style={styles.summaryLine}>Pagamento: {payment.toUpperCase()}</Text>

            <View style={styles.divider} />

            <View style={styles.summaryItemRow}>
              <Text style={styles.summaryLine}>Subtotal</Text>
              <Text style={styles.summaryVal}>{formatBRL(cart.subtotal)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.summaryItemRow}>
                <Text style={[styles.summaryLine, { color: colors.greenDark }]}>
                  Cupom ({coupon?.codigo})
                </Text>
                <Text style={[styles.summaryVal, { color: colors.greenDark }]}>
                  - {formatBRL(discount)}
                </Text>
              </View>
            )}
            <View style={styles.summaryItemRow}>
              <Text style={styles.summaryLine}>Frete</Text>
              <Text style={styles.summaryVal}>
                {shippingQuote?.frete_gratis ? 'Grátis' : formatBRL(shippingAmount)}
              </Text>
            </View>
            <Text style={styles.summaryTotal}>Total: {formatBRL(finalTotal)}</Text>
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {step > 1 && (
          <Button
            title="Voltar"
            icon="back"
            variant="neutral"
            size="lg"
            onPress={() => setStep((s) => (s - 1) as 1 | 2)}
          />
        )}
        <Button
          title={step < 3 ? 'Continuar' : submitting ? 'Enviando...' : 'Confirmar Pedido'}
          icon={step === 3 ? 'receiptCheck' : undefined}
          variant="primary"
          size="lg"
          loading={submitting}
          onPress={() => {
            if (step === 1) {
              if (canProceedStep1()) setStep(2);
            } else if (step === 2) {
              setStep(3);
            } else {
              handleConfirm();
            }
          }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  centerText: { textAlign: 'center' },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPink,
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: colors.pinkPale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.pink },
  stepNum: { fontWeight: '700', color: colors.muted },
  stepNumActive: { color: colors.white },
  stepLabel: { fontSize: 12, color: colors.muted },
  stepLabelActive: { color: colors.brownDark, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40, gap: 16 },
  card: { gap: 12 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { backgroundColor: colors.background },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.pinkLight,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: colors.pink, borderColor: colors.pink },
  checkLabel: { fontSize: 13, color: colors.text, flex: 1 },
  shippingBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.pinkSoft,
    gap: 4,
  },
  shippingTitle: { fontSize: 14, fontWeight: '800', color: colors.brownDark },
  shippingHint: { fontSize: 12, color: colors.text },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderPink,
  },
  optionRowActive: { borderColor: colors.pink, backgroundColor: colors.pinkSoft },
  couponRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  successText: { color: colors.greenDark, fontSize: 13, fontWeight: '600' },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  summaryItemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  summaryLine: { fontSize: 14, color: colors.text, flex: 1 },
  summaryVal: { fontSize: 14, fontWeight: '700', color: colors.brownDark },
  divider: { height: 1, backgroundColor: colors.borderPink, marginVertical: 4 },
  summaryTotal: { fontSize: 20, fontWeight: '800', color: colors.pink, marginTop: 6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
});
