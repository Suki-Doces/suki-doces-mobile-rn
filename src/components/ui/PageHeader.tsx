import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { typography } from '@/constants/theme';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Cabeçalho padronizado com altura, tamanho e peso idênticos em todas as telas. */
export function PageHeader({ title, subtitle, right, style }: PageHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.row}>
        <Text style={[typography.pageTitle, styles.title]} numberOfLines={1}>
          {title}
        </Text>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
      {subtitle ? <Text style={typography.pageSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
  row: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
  },
  right: {
    flexShrink: 0,
  },
});
