import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { ProductImage } from '@/components/ui/ProductImage';
import { colors } from '@/constants/colors';
import { cartAnimation, type FlyingCartItem } from '@/services/cartAnimation';

const ITEM_SIZE = 48;
const DURATION_MS = 640;

function FlyingChip({ item }: { item: FlyingCartItem }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.bezier(0.22, 0.78, 0.36, 1),
      useNativeDriver: true,
    }).start(() => {
      cartAnimation.complete(item.id);
    });
  }, [item.id, progress]);

  const dx = item.endX - item.startX;
  const dy = item.endY - item.startY;
  const arcLift = Math.min(110, Math.max(58, Math.abs(dy) * 0.25 + 56));

  const steps = [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1];
  const xOutputs = steps.map((t) => item.startX + dx * t - ITEM_SIZE / 2);
  const yOutputs = steps.map(
    (t) => item.startY + dy * t - 4 * arcLift * t * (1 - t) - ITEM_SIZE / 2,
  );

  const translateX = progress.interpolate({
    inputRange: steps,
    outputRange: xOutputs,
  });

  const translateY = progress.interpolate({
    inputRange: steps,
    outputRange: yOutputs,
  });

  const scale = progress.interpolate({
    inputRange: [0, 0.18, 0.6, 0.92, 1],
    outputRange: [0.85, 1.18, 0.92, 0.42, 0.24],
  });

  const rotate = progress.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: ['0deg', '-14deg', '16deg'],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.08, 0.86, 1],
    outputRange: [0.2, 1, 1, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flyingItem,
        {
          opacity,
          transform: [{ translateX }, { translateY }, { scale }, { rotate }],
        },
      ]}
    >
      <View style={styles.thumbCircle}>
        <ProductImage
          uri={item.image}
          style={styles.thumbImg}
          resizeMode="cover"
          placeholderSize={26}
          placeholderColor={colors.pink}
        />
      </View>
      <View style={styles.qtyBadge}>
        <Text style={styles.qtyText}>+{item.quantity}</Text>
      </View>
    </Animated.View>
  );
}

export function FlyToCartOverlay() {
  const items = useSyncExternalStore(
    cartAnimation.subscribeItems,
    cartAnimation.getItems,
    cartAnimation.getItems,
  );

  if (items.length === 0) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {items.map((item) => (
        <FlyingChip key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  flyingItem: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ITEM_SIZE,
    height: ITEM_SIZE,
  },
  thumbCircle: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: ITEM_SIZE / 2,
    backgroundColor: colors.white,
    borderWidth: 2.5,
    borderColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: colors.pink,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  qtyBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    backgroundColor: colors.pink,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
  },
});
