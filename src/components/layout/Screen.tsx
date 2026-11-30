import { useCallback, useRef } from 'react';
import { ScrollView, StyleSheet, type ScrollViewProps } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/colors';

interface ScreenProps extends ScrollViewProps {
  /** Aplica SafeArea superior (use true em telas sem header nativo do Stack). */
  safeTop?: boolean;
}

export function Screen({
  children,
  contentContainerStyle,
  safeTop = true,
  ...props
}: ScreenProps) {
  const scrollRef = useRef<ScrollView>(null);

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  return (
    <SafeAreaView style={styles.container} edges={safeTop ? ['top'] : []}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          { paddingTop: safeTop ? 8 : 12, paddingBottom: 96 },
          contentContainerStyle,
        ]}
        {...props}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
});
