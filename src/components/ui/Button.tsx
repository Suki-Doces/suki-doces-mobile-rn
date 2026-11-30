import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { colors, gradients } from '@/constants/colors';
import type { IconName } from '@/types/icon';

export type ButtonVariant =
  | 'primary'
  | 'brown'
  | 'secondary'
  | 'neutral'
  | 'dark'
  | 'glass'
  | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps {
  title?: string;
  onPress?: (event: GestureResponderEvent) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconSize?: number;
  iconPosition?: 'left' | 'right';
  borderRadius?: number;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const VARIANT_TOKENS: Record<
  ButtonVariant,
  {
    gradient: readonly [string, string];
    pressedBg: string;
    borderColor: string;
    textColor: string;
    highlightColor: string;
  }
> = {
  neutral: {
    gradient: gradients.tactileNeutral,
    pressedBg: colors.tactileLightPressed,
    borderColor: colors.tactileLightBorder,
    textColor: colors.tactileLightText,
    highlightColor: 'rgba(255, 255, 255, 0.75)',
  },
  dark: {
    gradient: gradients.tactileDark,
    pressedBg: colors.tactileDarkPressed,
    borderColor: colors.tactileDarkBorder,
    textColor: colors.tactileDarkText,
    highlightColor: 'rgba(255, 255, 255, 0.14)',
  },
  brown: {
    gradient: gradients.tactileBrown,
    pressedBg: colors.brandBrownDark,
    borderColor: colors.brandBrownBorder,
    textColor: colors.white,
    highlightColor: 'rgba(255, 255, 255, 0.18)',
  },
  primary: {
    gradient: gradients.tactilePrimary,
    pressedBg: colors.tactilePinkPressed,
    borderColor: colors.tactilePinkBorder,
    textColor: colors.white,
    highlightColor: 'rgba(255, 255, 255, 0.28)',
  },
  secondary: {
    gradient: gradients.tactileSecondary,
    pressedBg: '#f9d4e6',
    borderColor: colors.borderPink,
    textColor: colors.pinkDark,
    highlightColor: 'rgba(255, 255, 255, 0.8)',
  },
  glass: {
    gradient: gradients.tactileGlass,
    pressedBg: 'rgba(255, 255, 255, 0.34)',
    borderColor: 'rgba(255, 255, 255, 0.48)',
    textColor: colors.white,
    highlightColor: 'rgba(255, 255, 255, 0.35)',
  },
  danger: {
    gradient: gradients.tactileDanger,
    pressedBg: '#fecaca',
    borderColor: colors.dangerBorder,
    textColor: colors.danger,
    highlightColor: 'rgba(255, 255, 255, 0.7)',
  },
};

const SIZE_TOKENS: Record<
  ButtonSize,
  { height: number; paddingHorizontal: number; fontSize: number; iconSize: number; gap: number }
> = {
  xs: { height: 30, paddingHorizontal: 10, fontSize: 12, iconSize: 14, gap: 5 },
  sm: { height: 36, paddingHorizontal: 12, fontSize: 13, iconSize: 17, gap: 6 },
  md: { height: 42, paddingHorizontal: 14, fontSize: 14, iconSize: 18, gap: 8 },
  lg: { height: 48, paddingHorizontal: 18, fontSize: 15, iconSize: 20, gap: 8 },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconSize,
  iconPosition = 'left',
  borderRadius = 999,
  fullWidth = false,
  loading = false,
  disabled = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const theme = VARIANT_TOKENS[variant];
  const dims = SIZE_TOKENS[size];
  const isDisabled = disabled || loading;
  const isIconOnly = !title && !!icon;
  const isCircleIcon = isIconOnly && !fullWidth;
  const resolvedIconSize = iconSize ?? dims.iconSize;

  const animateScale = (toValue: number) => {
    Animated.spring(scaleAnim, {
      toValue,
      useNativeDriver: true,
      speed: 55,
      bounciness: 0,
    }).start();
  };

  return (
    <Animated.View
      style={[
        !isCircleIcon && styles.outer,
        fullWidth && styles.fullWidth,
        { transform: [{ scale: scaleAnim }] },
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={() => animateScale(0.97)}
        onPressOut={() => animateScale(1)}
        style={({ pressed }) => [
          styles.pressableBase,
          {
            height: dims.height,
            width: isCircleIcon ? dims.height : fullWidth ? '100%' : undefined,
            borderRadius,
            borderColor: theme.borderColor,
            backgroundColor: pressed ? theme.pressedBg : 'transparent',
          },
          isDisabled && styles.disabled,
        ]}
      >
        {({ pressed }) => (
          <LinearGradient
            colors={pressed ? [theme.pressedBg, theme.pressedBg] : theme.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[
              styles.fill,
              {
                gap: dims.gap,
                paddingHorizontal: isCircleIcon ? 0 : dims.paddingHorizontal,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[styles.topSheen, { backgroundColor: theme.highlightColor }]}
            />
            {loading ? (
              <ActivityIndicator size="small" color={theme.textColor} />
            ) : (
              <>
                {icon && iconPosition === 'left' && (
                  <Icon name={icon} size={resolvedIconSize} color={theme.textColor} />
                )}
                {!!title && (
                  <Text
                    style={[styles.label, { color: theme.textColor, fontSize: dims.fontSize }]}
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                )}
                {icon && iconPosition === 'right' && (
                  <Icon name={icon} size={resolvedIconSize} color={theme.textColor} />
                )}
              </>
            )}
          </LinearGradient>
        )}
      </Pressable>
    </Animated.View>
  );
}

interface ChipButtonProps {
  label: string;
  active?: boolean;
  activeVariant?: 'primary' | 'dark' | 'brown';
  size?: 'xs' | 'sm';
  icon?: IconName;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Chip em pílula padronizado para filtros, categorias e abas. */
export function ChipButton({
  label,
  active = false,
  activeVariant = 'brown',
  size = 'sm',
  icon,
  onPress,
  style,
}: ChipButtonProps) {
  return (
    <Button
      title={label}
      icon={icon}
      variant={active ? activeVariant : 'neutral'}
      size={size}
      onPress={onPress}
      style={style}
    />
  );
}

interface StepperPillProps {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDecrement?: boolean;
  disableIncrement?: boolean;
  size?: 'xs' | 'sm' | 'md';
  borderRadius?: number;
  fullWidth?: boolean;
  decrementLabel?: string;
  incrementLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Controle segmentado tátil com divisores verticais sutis ([ - | 1 | + ]).
 */
export function StepperPill({
  value,
  onDecrement,
  onIncrement,
  disableDecrement = false,
  disableIncrement = false,
  size = 'sm',
  borderRadius = 999,
  fullWidth = false,
  decrementLabel = 'Diminuir quantidade',
  incrementLabel = 'Aumentar quantidade',
  style,
}: StepperPillProps) {
  const height = size === 'md' ? 42 : size === 'xs' ? 32 : 36;
  const iconSize = size === 'md' ? 16 : size === 'xs' ? 13 : 14;
  const btnWidth = size === 'md' ? 38 : size === 'xs' ? 28 : 32;

  return (
    <LinearGradient
      colors={gradients.tactileNeutral}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[
        styles.stepper,
        { height, borderRadius },
        fullWidth && styles.stepperFullWidth,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decrementLabel}
        disabled={disableDecrement}
        onPress={onDecrement}
        style={({ pressed }) => [
          styles.stepperPart,
          { width: btnWidth },
          pressed && !disableDecrement && styles.stepperPartPressed,
          disableDecrement && styles.disabled,
        ]}
      >
        <Icon
          name="minus"
          size={iconSize}
          color={disableDecrement ? colors.muted : colors.tactileLightText}
        />
      </Pressable>

      <View style={styles.stepperDivider} />

      <View style={[styles.stepperValueWrap, { flex: 1 }]}>
        <Text style={styles.stepperValue}>{value}</Text>
      </View>

      <View style={styles.stepperDivider} />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={incrementLabel}
        disabled={disableIncrement}
        onPress={onIncrement}
        style={({ pressed }) => [
          styles.stepperPart,
          { width: btnWidth },
          pressed && !disableIncrement && styles.stepperPartPressed,
          disableIncrement && styles.disabled,
        ]}
      >
        <Icon
          name="plus"
          size={iconSize}
          color={disableIncrement ? colors.muted : colors.tactileLightText}
        />
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignSelf: 'flex-start',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  pressableBase: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    opacity: 0.55,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontWeight: '700',
    letterSpacing: -0.15,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.tactileLightBorder,
    overflow: 'hidden',
  },
  stepperFullWidth: {
    width: '100%',
  },
  stepperPart: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperPartPressed: {
    backgroundColor: colors.tactileLightPressed,
  },
  stepperDivider: {
    width: 1,
    height: '52%',
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
  },
  stepperValueWrap: {
    minWidth: 22,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.tactileLightText,
  },
});
