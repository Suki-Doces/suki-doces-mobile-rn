import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'expo-router';
import {
  Animated,
  Image,
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { colors } from '@/constants/colors';
import { useCart } from '@/hooks/useCart';
import { useSession } from '@/hooks/useSession';
import { getRawImageUrl, isValidImageUri, normalizeImageUrl } from '@/lib/image';
import { cartAnimation } from '@/services/cartAnimation';
import { catalogSearchStore } from '@/services/catalogSearchStore';
import { formatBRL } from '@/services/productService';

const NAV_PADDING = 4;

/** Formata para "PrimeiroNome I." (nome + inicial do último sobrenome). */
function formatShortUserName(fullName?: string | null): string {
  if (!fullName || !fullName.trim()) return 'Perfil';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${parts[0]} ${lastInitial}.`;
}

export function BottomNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const { user } = useSession();
  const cart = useCart();
  const searchState = useSyncExternalStore(
    catalogSearchStore.subscribe,
    catalogSearchStore.get,
    catalogSearchStore.get,
  );

  const [navInnerWidth, setNavInnerWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [avatarStage, setAvatarStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  const cartSlotRef = useRef<View>(null);
  const indicatorX = useRef(new Animated.Value(0)).current;
  const indicatorInitRef = useRef(false);

  const slot0SwapAnim = useRef(new Animated.Value(1)).current;
  const prevShowHomeRef = useRef<boolean | null>(null);

  const slotScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  const cartBounceAnim = useRef(new Animated.Value(1)).current;
  const cartRippleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setAvatarStage('primary');
  }, [user?.foto_perfil]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isCatalogRoute = pathname.includes('/catalog');
  const isCartRoute = pathname.includes('/cart');
  const isProfileRoute = pathname.includes('/profile');

  const showHomeBtn = isCatalogRoute || isProfileRoute;
  const isSearchHighlighted = isCatalogRoute && (searchState.isFocused || searchState.hasQuery);

  const activeSlot: 0 | 1 | 2 | 3 = isProfileRoute
    ? 3
    : isCartRoute
      ? 2
      : isSearchHighlighted
        ? 1
        : 0;

  const displayName = formatShortUserName(user?.nome);
  const cartValue = cart.itemCount > 0 ? cart.subtotal || cart.total : 0;
  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'ios' ? 12 : 10);
  const slotWidth = navInnerWidth > 0 ? navInnerWidth / 4 : 0;

  const normalizedAvatar = normalizeImageUrl(user?.foto_perfil);
  const rawAvatar = getRawImageUrl(user?.foto_perfil);
  const activeAvatarUri =
    avatarStage === 'primary' ? normalizedAvatar : avatarStage === 'fallback' ? rawAvatar : '';
  const hasAvatar = avatarStage !== 'failed' && isValidImageUri(activeAvatarUri);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const targetX = activeSlot * slotWidth;
    if (!indicatorInitRef.current) {
      indicatorX.setValue(targetX);
      indicatorInitRef.current = true;
    } else {
      Animated.spring(indicatorX, {
        toValue: targetX,
        useNativeDriver: true,
        damping: 18,
        stiffness: 210,
        mass: 0.85,
      }).start();
    }

    slotScales.forEach((anim, idx) => {
      Animated.spring(anim, {
        toValue: idx === activeSlot ? 1.07 : 1,
        useNativeDriver: true,
        damping: 16,
        stiffness: 220,
      }).start();
    });
  }, [activeSlot, slotWidth, indicatorX, slotScales]);

  useEffect(() => {
    if (prevShowHomeRef.current === null) {
      prevShowHomeRef.current = showHomeBtn;
      return;
    }
    if (prevShowHomeRef.current !== showHomeBtn) {
      prevShowHomeRef.current = showHomeBtn;
      slot0SwapAnim.setValue(0);
      Animated.spring(slot0SwapAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 16,
        stiffness: 220,
      }).start();
    }
  }, [showHomeBtn, slot0SwapAnim]);

  const measureCartSlot = useCallback(() => {
    cartSlotRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        cartAnimation.registerTarget(x + width / 2, y + height / 2);
      }
    });
  }, []);

  useEffect(() => {
    if (keyboardVisible) return;
    const timer = setTimeout(measureCartSlot, 150);
    return () => clearTimeout(timer);
  }, [measureCartSlot, pathname, bottomOffset, keyboardVisible]);

  useEffect(() => {
    return cartAnimation.subscribePulse(() => {
      cartBounceAnim.setValue(1);
      cartRippleAnim.setValue(0);

      Animated.parallel([
        Animated.sequence([
          Animated.spring(cartBounceAnim, {
            toValue: 1.26,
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
        ]),
        Animated.timing(cartRippleAnim, {
          toValue: 1,
          duration: 460,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [cartBounceAnim, cartRippleAnim]);

  if (keyboardVisible) {
    return null;
  }

  const handleNavLayout = (event: LayoutChangeEvent) => {
    const inner = Math.max(0, event.nativeEvent.layout.width - NAV_PADDING * 2);
    setNavInnerWidth(inner);
  };

  const handleSlot0Press = () => {
    catalogSearchStore.setFocused(false);
    if (showHomeBtn) {
      router.navigate('/(tabs)');
    } else {
      router.navigate('/(tabs)/catalog');
    }
  };

  const handleSearchPress = () => {
    catalogSearchStore.requestFocus();
    if (!isCatalogRoute) {
      router.navigate('/(tabs)/catalog');
    }
  };

  const handleCartPress = () => {
    catalogSearchStore.setFocused(false);
    router.navigate('/(tabs)/cart');
  };

  const handleProfilePress = () => {
    catalogSearchStore.setFocused(false);
    router.navigate('/(tabs)/profile');
  };

  const slot0TranslateY = slot0SwapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [7, 0],
  });

  const slot0Scale = slot0SwapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.84, 1],
  });

  const rippleScale = cartRippleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 2.1],
  });

  const rippleOpacity = cartRippleAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.45, 0],
  });

  const navContent = (
    <View style={styles.innerRow} onLayout={handleNavLayout}>
      {slotWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            {
              width: slotWidth,
              transform: [{ translateX: indicatorX }],
            },
          ]}
        />
      ) : null}

      {/* Slot 0: Produtos <-> Home */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={showHomeBtn ? 'Página inicial' : 'Produtos'}
        style={styles.slot}
        onPress={handleSlot0Press}
      >
        <Animated.View
          style={[
            styles.slotContent,
            {
              opacity: slot0SwapAnim,
              transform: [
                { translateY: slot0TranslateY },
                { scale: Animated.multiply(slotScales[0], slot0Scale) },
              ],
            },
          ]}
        >
          <Icon
            name={showHomeBtn ? 'home' : 'products'}
            size={20}
            color={activeSlot === 0 ? colors.pinkDark : colors.brandBrown}
          />
          <Text style={[styles.label, activeSlot === 0 && styles.labelActive]} numberOfLines={1}>
            {showHomeBtn ? 'Home' : 'Produtos'}
          </Text>
        </Animated.View>
      </Pressable>

      {/* Slot 1: Procurar */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Procurar produtos"
        style={styles.slot}
        onPress={handleSearchPress}
      >
        <Animated.View style={[styles.slotContent, { transform: [{ scale: slotScales[1] }] }]}>
          <Icon
            name="search"
            size={20}
            color={activeSlot === 1 ? colors.pinkDark : colors.brandBrown}
          />
          <Text style={[styles.label, activeSlot === 1 && styles.labelActive]} numberOfLines={1}>
            Procurar
          </Text>
        </Animated.View>
      </Pressable>

      {/* Slot 2: Carrinho */}
      <View
        ref={cartSlotRef}
        collapsable={false}
        onLayout={measureCartSlot}
        style={styles.slot}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Carrinho de Compras"
          style={styles.slotPressable}
          onPress={handleCartPress}
        >
          <Animated.View style={[styles.slotContent, { transform: [{ scale: slotScales[2] }] }]}>
            <View style={styles.cartIconWrap}>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.cartRipple,
                  {
                    opacity: rippleOpacity,
                    transform: [{ scale: rippleScale }],
                  },
                ]}
              />
              <Animated.View style={{ transform: [{ scale: cartBounceAnim }] }}>
                <Icon
                  name="cart"
                  size={20}
                  color={activeSlot === 2 ? colors.pinkDark : colors.brandBrown}
                />
                {cart.itemCount > 0 ? (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>
                      {cart.itemCount > 99 ? '99+' : cart.itemCount}
                    </Text>
                  </View>
                ) : null}
              </Animated.View>
            </View>
            <Text style={[styles.label, activeSlot === 2 && styles.labelActive]} numberOfLines={1}>
              {cartValue === 0 ? 'Carrinho' : formatBRL(cartValue)}
            </Text>
          </Animated.View>
        </Pressable>
      </View>

      {/* Slot 3: Perfil (foto de cliente ou admin no lugar do ícone + Nome I.) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Perfil"
        style={styles.slot}
        onPress={handleProfilePress}
      >
        <Animated.View style={[styles.slotContent, { transform: [{ scale: slotScales[3] }] }]}>
          {hasAvatar ? (
            <Image
              source={{ uri: activeAvatarUri }}
              style={[styles.profileAvatarImg, activeSlot === 3 && styles.profileAvatarImgActive]}
              onError={() => {
                if (avatarStage === 'primary' && rawAvatar && rawAvatar !== normalizedAvatar) {
                  setAvatarStage('fallback');
                } else {
                  setAvatarStage('failed');
                }
              }}
            />
          ) : (
            <Icon
              name="profile"
              size={20}
              color={activeSlot === 3 ? colors.pinkDark : colors.brandBrown}
            />
          )}
          <Text style={[styles.label, activeSlot === 3 && styles.labelActive]} numberOfLines={1}>
            {displayName}
          </Text>
        </Animated.View>
      </Pressable>
    </View>
  );

  return (
    <View style={[styles.navWrapper, { bottom: bottomOffset }]} pointerEvents="box-none">
      {Platform.OS === 'ios' ? (
        <View style={styles.iosShadowWrap}>
          <GlassView style={styles.hoverNavIos}>{navContent}</GlassView>
        </View>
      ) : (
        <LinearGradient
          colors={['rgba(249, 198, 218, 0.94)', 'rgba(245, 174, 203, 0.90)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.hoverNavAndroid}
        >
          {navContent}
        </LinearGradient>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  navWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  iosShadowWrap: {
    width: '88%',
    maxWidth: 336,
    borderRadius: 26,
    shadowColor: colors.brownDark,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  hoverNavIos: {
    height: 58,
    width: '100%',
    borderRadius: 26,
    backgroundColor: 'rgba(247, 181, 204, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    overflow: 'hidden',
  },
  hoverNavAndroid: {
    height: 58,
    width: '88%',
    maxWidth: 336,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.78)',
    overflow: 'hidden',
  },
  innerRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: NAV_PADDING,
    position: 'relative',
    backgroundColor: 'transparent',
  },
  activePill: {
    position: 'absolute',
    top: NAV_PADDING,
    bottom: NAV_PADDING,
    left: NAV_PADDING,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.64)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.82)',
  },
  slot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  slotPressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  slotContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 3,
    backgroundColor: 'transparent',
  },
  cartIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartRipple: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.pink,
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -9,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 3,
    backgroundColor: colors.pink,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: colors.white,
    fontSize: 9.5,
    fontWeight: '800',
  },
  profileAvatarImg: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.brandBrown,
    backgroundColor: colors.pinkSoft,
  },
  profileAvatarImgActive: {
    borderColor: colors.pinkDark,
  },
  label: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.brandBrown,
    backgroundColor: 'transparent',
  },
  labelActive: {
    color: colors.pinkDark,
    fontWeight: '700',
  },
});
