import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { CandyPlaceholderIcon } from '@/components/home/CandyPlaceholderIcon';
import { SkeletonBox } from '@/components/ui/LoadingState';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { ProductItem } from '@/interfaces/home';
import { productService } from '@/services/productService';

export function LoginHighlights() {
  const [items, setItems] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    productService
      .getBestSellers()
      .then((list) => {
        if (active) setItems(list.slice(0, 4));
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loading && items.length === 0) return null;

  return (
    <View style={[surfaces.card, styles.container]}>
      <SectionTitle title="Destaques da Suki Doces" subtitle="Entre para montar seu carrinho" />

      {loading ? (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.miniCard}>
              <SkeletonBox width={48} height={48} borderRadius={12} />
              <View style={{ flex: 1, gap: 6 }}>
                <SkeletonBox width="70%" height={14} />
                <SkeletonBox width="35%" height={14} />
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.list}>
          {items.map((p) => (
            <View key={p.id} style={styles.miniCard}>
              <View style={styles.thumbBox}>
                {p.image ? (
                  <Image source={{ uri: p.image }} style={styles.thumbImg} />
                ) : (
                  <CandyPlaceholderIcon size={28} color="#6e7278" />
                )}
              </View>
              <View style={styles.info}>
                <Text style={typography.cardTitle} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={typography.price}>{p.price}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  list: {
    gap: 10,
  },
  miniCard: {
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.borderPink,
  },
  thumbBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: 2,
  },
});
