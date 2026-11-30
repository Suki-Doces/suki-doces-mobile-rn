import { StyleSheet } from 'react-native';
import { colors } from '@/constants/colors';

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

/** Tipografia e superfícies padronizadas em todas as telas do app. */
export const typography = StyleSheet.create({
  pageTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.25,
    color: colors.brownDark,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: colors.muted,
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.brownDark,
  },
  cardTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    color: colors.brownDark,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  price: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: colors.pink,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: colors.brownDark,
  },
});

export const surfaces = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderPink,
    shadowColor: colors.brownDark,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  input: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderPink,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.brownDark,
  },
});
