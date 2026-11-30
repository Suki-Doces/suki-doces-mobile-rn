import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/constants/colors';
import { typography } from '@/constants/theme';

interface SectionTitleProps {
  title: string;
  highlight?: string;
  subtitle?: string;
  centered?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Título de seção padronizado em todo o app. */
export function SectionTitle({
  title,
  highlight,
  subtitle,
  centered = false,
  style,
}: SectionTitleProps) {
  return (
    <View style={[styles.wrap, centered && styles.centered, style]}>
      <Text style={[typography.sectionTitle, centered && styles.textCenter]}>
        {title}
        {highlight ? <Text style={styles.highlight}> {highlight}</Text> : null}
      </Text>
      {subtitle ? (
        <Text style={[typography.pageSubtitle, centered && styles.textCenter]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 4,
  },
  centered: {
    alignItems: 'center',
  },
  textCenter: {
    textAlign: 'center',
  },
  highlight: {
    color: colors.pink,
  },
});
