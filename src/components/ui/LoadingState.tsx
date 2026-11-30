import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  type LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';
import { surfaces } from '@/constants/theme';

export type LoadingVariant =
  | 'home'
  | 'catalog'
  | 'catalog-grid'
  | 'product'
  | 'cart'
  | 'orders'
  | 'profile'
  | 'profile-edit'
  | 'checkout'
  | 'messages';

interface SkeletonBoxProps {
  width?: DimensionValue;
  height?: number;
  aspectRatio?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Bloco skeleton com animação shimmer deslizante suave (60fps nativo)
 * para antecipar exatamente os elementos que estão prestes a aparecer.
 */
export function SkeletonBox({
  width = '100%',
  height,
  aspectRatio,
  borderRadius = 12,
  style,
}: SkeletonBoxProps) {
  const [boxWidth, setBoxWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1250,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const onLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0 && w !== boxWidth) setBoxWidth(w);
  };

  const shimmerWidth = Math.max(80, boxWidth * 0.65);
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-shimmerWidth, Math.max(boxWidth, 160) + shimmerWidth],
  });

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.skeletonBase,
        {
          width,
          ...(height !== undefined ? { height } : null),
          ...(aspectRatio !== undefined ? { aspectRatio } : null),
          borderRadius,
        },
        style,
      ]}
    >
      {boxWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBand,
            {
              width: shimmerWidth,
              transform: [{ translateX }],
            },
          ]}
        >
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0)',
              'rgba(255, 255, 255, 0.58)',
              'rgba(255, 255, 255, 0)',
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

interface LoadingStateProps {
  variant: LoadingVariant;
  message?: string;
  /** Aplica SafeArea superior quando ocupa a tela inteira sem header de stack. */
  safeTop?: boolean;
}

function CatalogCardSkeleton() {
  return (
    <View style={styles.catalogCard}>
      <View style={styles.cardImageFrame}>
        <SkeletonBox aspectRatio={1} borderRadius={12} />
      </View>
      <View style={styles.cardTextPad}>
        <SkeletonBox width="88%" height={13} borderRadius={6} />
        <SkeletonBox width="58%" height={13} borderRadius={6} />
      </View>
      <View style={styles.catalogPriceActionRow}>
        <SkeletonBox width="46%" height={17} borderRadius={6} />
        <SkeletonBox width={36} height={36} borderRadius={10} />
      </View>
    </View>
  );
}

function ShortCatalogCardSkeleton() {
  return (
    <View style={styles.catalogCard}>
      <View style={styles.cardImageFrame}>
        <SkeletonBox aspectRatio={1} borderRadius={12} />
      </View>
      <View style={styles.cardTextPad}>
        <SkeletonBox width="86%" height={13} borderRadius={6} />
        <SkeletonBox width="55%" height={13} borderRadius={6} />
      </View>
      <View style={styles.shortCardBody}>
        <SkeletonBox width="46%" height={16} borderRadius={6} />
        <SkeletonBox height={34} borderRadius={10} />
        <SkeletonBox height={36} borderRadius={10} />
      </View>
    </View>
  );
}

/**
 * Estado único de carregamento enquanto o backend responde:
 * mostra somente o shimmer fiel aos componentes que estão por vir em cada tela.
 */
export function LoadingState({ variant, safeTop = false }: LoadingStateProps) {
  const insets = useSafeAreaInsets();

  if (variant === 'messages') {
    return (
      <View style={styles.inlineWrap}>
        {[0, 1].map((i) => (
          <View key={i} style={styles.messageCard}>
            <View style={styles.rowBetween}>
              <SkeletonBox width={84} height={12} borderRadius={999} />
              <SkeletonBox width={68} height={12} borderRadius={999} />
            </View>
            <SkeletonBox width={150} height={11} borderRadius={6} />
            <SkeletonBox width="100%" height={14} borderRadius={6} />
            <SkeletonBox width="72%" height={14} borderRadius={6} />
          </View>
        ))}
      </View>
    );
  }

  if (variant === 'catalog-grid') {
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.catalogGridWrap}
      >
        <View style={styles.twoColGrid}>
          {[0, 1, 2, 3].map((i) => (
            <CatalogCardSkeleton key={i} />
          ))}
        </View>
      </ScrollView>
    );
  }

  if (variant === 'home') {
    return (
      <SafeAreaView style={styles.safeRoot} edges={safeTop ? ['top'] : []}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.homeContent}
        >
          {/* Cabeçalho "Bem-vindo" */}
          <View style={styles.padH16}>
            <SkeletonBox width={128} height={24} borderRadius={8} />
          </View>

          {/* HeroCarousel (slide central + bolinhas indicadoras) */}
          <View style={styles.carouselSkeletonWrap}>
            <SkeletonBox width="80%" height={216} borderRadius={20} />
            <View style={styles.dotsRow}>
              <SkeletonBox width={22} height={7} borderRadius={4} />
              <SkeletonBox width={7} height={7} borderRadius={4} />
              <SkeletonBox width={7} height={7} borderRadius={4} />
              <SkeletonBox width={7} height={7} borderRadius={4} />
            </View>
          </View>

          {/* AboutCallout */}
          <View style={[surfaces.card, styles.aboutSkeleton]}>
            <SkeletonBox width="72%" height={17} borderRadius={7} />
            <SkeletonBox width="100%" height={13} borderRadius={6} />
            <SkeletonBox width="84%" height={13} borderRadius={6} />
            <SkeletonBox width={136} height={40} borderRadius={999} />
          </View>

          {/* ShortCatalog (largura total + abas + 2 colunas) */}
          <View style={styles.shortCatalogSkeleton}>
            <View style={styles.centerRow}>
              <SkeletonBox width={130} height={18} borderRadius={7} />
            </View>
            <View style={styles.centerRow}>
              <SkeletonBox width={118} height={36} borderRadius={999} />
              <SkeletonBox width={112} height={36} borderRadius={999} />
            </View>
            <View style={styles.twoColGrid}>
              <ShortCatalogCardSkeleton />
              <ShortCatalogCardSkeleton />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (variant === 'catalog') {
    return (
      <SafeAreaView style={styles.safeRoot} edges={safeTop ? ['top'] : []}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.catalogFullContent}
        >
          {/* Header Catálogo + botão circular AI Chat */}
          <View style={[styles.padH16, styles.rowBetween]}>
            <SkeletonBox width={112} height={24} borderRadius={8} />
            <SkeletonBox width={36} height={36} borderRadius={999} />
          </View>

          {/* Barra de pesquisa compacta */}
          <View style={styles.padH16}>
            <SkeletonBox height={38} borderRadius={999} />
          </View>

          {/* Barra de filtros: [Filtros] | [Todos] [Cat1] [Cat2] */}
          <View style={[styles.padH16, styles.chipsRow]}>
            <SkeletonBox width={82} height={30} borderRadius={999} />
            <View style={styles.chipSeparator} />
            <SkeletonBox width={68} height={30} borderRadius={999} />
            <SkeletonBox width={104} height={30} borderRadius={999} />
            <SkeletonBox width={88} height={30} borderRadius={999} />
          </View>

          {/* Grid de produtos */}
          <View style={styles.catalogGridWrap}>
            <View style={styles.twoColGrid}>
              {[0, 1, 2, 3].map((i) => (
                <CatalogCardSkeleton key={i} />
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (variant === 'product') {
    return (
      <View style={styles.productScreen}>
        <View style={styles.productHeroWrap}>
          <SkeletonBox height={320} borderRadius={0} />
          <View style={[styles.floatingBtnLeft, { top: insets.top + 10 }]}>
            <SkeletonBox width={42} height={42} borderRadius={999} />
          </View>
          <View style={[styles.floatingBtnRight, { top: insets.top + 10 }]}>
            <SkeletonBox width={42} height={42} borderRadius={999} />
          </View>
        </View>

        <View style={styles.productSheet}>
          <SkeletonBox width={98} height={24} borderRadius={999} />
          <SkeletonBox width="82%" height={24} borderRadius={8} />
          <SkeletonBox width={112} height={26} borderRadius={8} />
          <SkeletonBox width={96} height={13} borderRadius={6} />
          <View style={styles.gap8}>
            <SkeletonBox width="100%" height={14} borderRadius={6} />
            <SkeletonBox width="92%" height={14} borderRadius={6} />
            <SkeletonBox width="68%" height={14} borderRadius={6} />
          </View>
        </View>

        <View style={[styles.productStickyBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <SkeletonBox width={116} height={42} borderRadius={999} />
          <SkeletonBox height={48} borderRadius={999} style={{ flex: 1 }} />
        </View>
      </View>
    );
  }

  if (variant === 'cart') {
    return (
      <SafeAreaView style={styles.safeRoot} edges={safeTop ? ['top'] : []}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.paddedList}>
          {/* Header Carrinho + Limpar */}
          <View style={styles.rowBetween}>
            <SkeletonBox width={108} height={24} borderRadius={8} />
            <SkeletonBox width={82} height={30} borderRadius={999} />
          </View>

          {/* Cards no layout novo: Foto + Stepper à esquerda; Nome, unitário, estoque, Total + Excluir à direita */}
          {[0, 1].map((i) => (
            <View key={i} style={[surfaces.card, styles.cartCard]}>
              <View style={styles.cartLeftCol}>
                <SkeletonBox width={96} height={96} borderRadius={12} />
                <SkeletonBox width={96} height={32} borderRadius={999} />
              </View>
              <View style={styles.cartRightCol}>
                <View style={styles.gap6}>
                  <SkeletonBox width="90%" height={15} borderRadius={6} />
                  <SkeletonBox width="62%" height={15} borderRadius={6} />
                  <SkeletonBox width="52%" height={12} borderRadius={6} />
                  <SkeletonBox width="40%" height={12} borderRadius={6} />
                </View>
                <View style={styles.rowBetween}>
                  <SkeletonBox width={84} height={20} borderRadius={6} />
                  <SkeletonBox width={36} height={36} borderRadius={999} />
                </View>
              </View>
            </View>
          ))}

          {/* Resumo + Botão checkout */}
          <View style={[surfaces.card, styles.gap10]}>
            <View style={styles.rowBetween}>
              <SkeletonBox width={70} height={14} borderRadius={6} />
              <SkeletonBox width={74} height={14} borderRadius={6} />
            </View>
            <View style={styles.rowBetween}>
              <SkeletonBox width={98} height={14} borderRadius={6} />
              <SkeletonBox width={118} height={14} borderRadius={6} />
            </View>
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <SkeletonBox width={76} height={18} borderRadius={6} />
              <SkeletonBox width={90} height={18} borderRadius={6} />
            </View>
          </View>

          <SkeletonBox height={48} borderRadius={999} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (variant === 'orders') {
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stackContent}>
        <SkeletonBox width="92%" height={13} borderRadius={6} />
        {[0, 1, 2].map((i) => (
          <View key={i} style={[surfaces.card, styles.gap8]}>
            <View style={styles.rowBetween}>
              <SkeletonBox width={68} height={18} borderRadius={6} />
              <SkeletonBox width={82} height={24} borderRadius={999} />
            </View>
            <SkeletonBox width="74%" height={12} borderRadius={6} />
            <SkeletonBox width="86%" height={14} borderRadius={6} />
            <SkeletonBox width="64%" height={14} borderRadius={6} />
            <SkeletonBox width={94} height={12} borderRadius={6} />
            <View style={[styles.rowBetween, { marginTop: 4 }]}>
              <SkeletonBox width={86} height={19} borderRadius={6} />
              <SkeletonBox width={72} height={16} borderRadius={6} />
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  if (variant === 'profile') {
    return (
      <SafeAreaView style={styles.safeRoot} edges={safeTop ? ['top'] : []}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.paddedList}>
          <SkeletonBox width={84} height={24} borderRadius={8} />
          <View style={[surfaces.card, styles.profileUserRow]}>
            <SkeletonBox width={52} height={52} borderRadius={999} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonBox width="56%" height={16} borderRadius={6} />
              <SkeletonBox width="78%" height={12} borderRadius={6} />
            </View>
          </View>
          <View style={[surfaces.card, styles.profileMenuCard]}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={[styles.profileMenuRow, i === 3 && { borderBottomWidth: 0 }]}>
                <SkeletonBox width={34} height={34} borderRadius={999} />
                <SkeletonBox width="52%" height={15} borderRadius={6} />
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (variant === 'profile-edit') {
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stackContent}>
        <View style={[surfaces.card, styles.gap12]}>
          <SkeletonBox width={132} height={18} borderRadius={7} />
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={styles.gap6}>
              <SkeletonBox width={110} height={13} borderRadius={6} />
              <SkeletonBox height={48} borderRadius={14} />
            </View>
          ))}
          <SkeletonBox width={148} height={18} borderRadius={7} style={{ marginTop: 4 }} />
          <View style={styles.gap6}>
            <SkeletonBox width={64} height={13} borderRadius={6} />
            <SkeletonBox height={48} borderRadius={14} />
          </View>
          <SkeletonBox height={48} borderRadius={999} />
        </View>
      </ScrollView>
    );
  }

  // 'checkout'
  return (
    <View style={styles.checkoutRoot}>
      <View style={styles.checkoutStepper}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.checkoutStepItem}>
            <SkeletonBox width={28} height={28} borderRadius={999} />
            <SkeletonBox width={54} height={11} borderRadius={6} />
          </View>
        ))}
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.stackContent}>
        <View style={[surfaces.card, styles.gap12]}>
          <SkeletonBox width={160} height={18} borderRadius={7} />
          <SkeletonBox height={48} borderRadius={14} />
          <SkeletonBox height={48} borderRadius={14} />
          <View style={styles.rowGap10}>
            <SkeletonBox height={48} borderRadius={14} style={{ flex: 1 }} />
            <SkeletonBox height={48} borderRadius={14} style={{ flex: 1.4 }} />
          </View>
          <SkeletonBox height={48} borderRadius={14} />
          <SkeletonBox height={64} borderRadius={14} />
        </View>
      </ScrollView>
      <View style={[styles.checkoutFooter, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <SkeletonBox height={48} borderRadius={999} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: colors.background,
  },
  skeletonBase: {
    backgroundColor: colors.skeleton,
    overflow: 'hidden',
  },
  shimmerBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  padH16: {
    paddingHorizontal: 16,
  },
  homeContent: {
    paddingTop: 8,
    paddingBottom: 96,
    gap: 16,
  },
  carouselSkeletonWrap: {
    alignItems: 'center',
    gap: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  aboutSkeleton: {
    marginHorizontal: 16,
    gap: 10,
  },
  shortCatalogSkeleton: {
    paddingVertical: 16,
    paddingHorizontal: 10,
    backgroundColor: colors.pinkSurface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderPink,
    gap: 12,
  },
  centerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  catalogFullContent: {
    paddingTop: 8,
    paddingBottom: 96,
    gap: 10,
  },
  catalogGridWrap: {
    paddingHorizontal: 12,
    paddingBottom: 96,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipSeparator: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
  },
  twoColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  catalogCard: {
    ...surfaces.card,
    width: '48.8%',
    borderRadius: 16,
    padding: 0,
    overflow: 'hidden',
  },
  cardImageFrame: {
    padding: 4,
    paddingBottom: 0,
  },
  cardTextPad: {
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 5,
  },
  catalogPriceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 8,
  },
  shortCardBody: {
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
  },
  productScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  productHeroWrap: {
    position: 'relative',
  },
  floatingBtnLeft: {
    position: 'absolute',
    left: 16,
  },
  floatingBtnRight: {
    position: 'absolute',
    right: 16,
  },
  productSheet: {
    marginTop: -24,
    backgroundColor: colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 10,
  },
  productStickyBar: {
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
  paddedList: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 96,
    gap: 12,
  },
  stackContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 12,
  },
  cartCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
    padding: 10,
  },
  cartLeftCol: {
    width: 96,
    gap: 8,
  },
  cartRightCol: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 8,
  },
  profileUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileMenuCard: {
    padding: 0,
    overflow: 'hidden',
  },
  profileMenuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPink,
  },
  checkoutRoot: {
    flex: 1,
    backgroundColor: colors.background,
  },
  checkoutStepper: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPink,
  },
  checkoutStepItem: {
    alignItems: 'center',
    gap: 5,
  },
  checkoutFooter: {
    padding: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
  inlineWrap: {
    gap: 10,
  },
  messageCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderPink,
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowGap10: {
    flexDirection: 'row',
    gap: 10,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderPink,
    marginVertical: 2,
  },
  gap6: { gap: 6 },
  gap8: { gap: 8 },
  gap10: { gap: 10 },
  gap12: { gap: 12 },
});
