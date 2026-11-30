import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Alert,
  FlatList,
  type GestureResponderEvent,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Button, ChipButton } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProductImage } from '@/components/ui/ProductImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { radius, surfaces, typography } from '@/constants/theme';
import type { ProductItem } from '@/interfaces/home';
import { aiChatStore } from '@/services/aiChatStore';
import { cartAnimation } from '@/services/cartAnimation';
import { cartStore } from '@/services/cartStore';
import { catalogSearchStore } from '@/services/catalogSearchStore';
import {
  productService,
  type ApiCategory,
  type ProductSortFilter,
} from '@/services/productService';

type CollectionFilter = 'all' | 'bestsellers' | 'releases';
type PriceOrder = 'default' | 'lowest' | 'highest';

const COLLECTION_OPTIONS: { value: CollectionFilter; label: string }[] = [
  { value: 'all', label: 'Todos os produtos' },
  { value: 'bestsellers', label: 'Mais vendidos' },
  { value: 'releases', label: 'Lançamentos' },
];

const PRICE_ORDER_OPTIONS: { value: PriceOrder; label: string }[] = [
  { value: 'default', label: 'Padrão' },
  { value: 'lowest', label: 'Menor preço' },
  { value: 'highest', label: 'Maior preço' },
];

export default function CatalogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;

  const params = useLocalSearchParams<{ categoria?: string; busca?: string }>();

  const searchStoreState = useSyncExternalStore(
    catalogSearchStore.subscribe,
    catalogSearchStore.get,
    catalogSearchStore.get,
  );

  const searchInputRef = useRef<TextInput>(null);
  const listRef = useRef<FlatList<ProductItem>>(null);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [search, setSearch] = useState(params.busca ?? '');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    params.categoria && !Number.isNaN(Number(params.categoria)) ? Number(params.categoria) : null,
  );

  const [collectionFilter, setCollectionFilter] = useState<CollectionFilter>('all');
  const [priceOrder, setPriceOrder] = useState<PriceOrder>('default');

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftCollection, setDraftCollection] = useState<CollectionFilter>('all');
  const [draftPriceOrder, setDraftPriceOrder] = useState<PriceOrder>('default');

  const [initialLoading, setInitialLoading] = useState(true);
  const [filtering, setFiltering] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const loadedOnceRef = useRef(false);

  useEffect(() => {
    if (params.busca !== undefined) {
      setSearch(params.busca);
    }
    if (params.categoria !== undefined) {
      const parsed = Number(params.categoria);
      setSelectedCategoryId(!Number.isNaN(parsed) && parsed > 0 ? parsed : null);
    }
  }, [params.busca, params.categoria]);

  useEffect(() => {
    catalogSearchStore.setHasQuery(search.trim().length > 0);
  }, [search]);

  useEffect(() => {
    const reqId = searchStoreState.focusRequestId;
    if (!reqId || initialLoading) return;

    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
      catalogSearchStore.consumeFocusRequest(reqId);
    }, 100);

    return () => clearTimeout(timer);
  }, [searchStoreState.focusRequestId, initialLoading]);

  useFocusEffect(
    useCallback(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
      const pendingId = catalogSearchStore.get().focusRequestId;
      if (pendingId && !initialLoading) {
        const timer = setTimeout(() => {
          searchInputRef.current?.focus();
          catalogSearchStore.consumeFocusRequest(pendingId);
        }, 120);
        return () => clearTimeout(timer);
      }
      return undefined;
    }, [initialLoading]),
  );

  const loadData = useCallback(async () => {
    if (loadedOnceRef.current) {
      setFiltering(true);
    }
    try {
      const apiSort: ProductSortFilter | undefined =
        priceOrder === 'lowest'
          ? 'menor-preco'
          : priceOrder === 'highest'
            ? 'maior-preco'
            : undefined;

      const fetchProducts = async (): Promise<ProductItem[]> => {
        if (collectionFilter === 'bestsellers') {
          return productService.getBestSellers();
        }
        if (collectionFilter === 'releases') {
          return productService.getNewArrivals();
        }
        return productService.getProducts({
          ...(selectedCategoryId ? { categoria: selectedCategoryId } : {}),
          ...(apiSort ? { filtro: apiSort } : {}),
        });
      };

      const [prods, cats] = await Promise.all([
        fetchProducts(),
        productService.getCategories(),
      ]);

      setProducts(prods);
      setCategories(cats);
      setError('');
      loadedOnceRef.current = true;
    } catch (err) {
      setError((err as Error).message || 'Não foi possível carregar o catálogo.');
    } finally {
      setInitialLoading(false);
      setFiltering(false);
      setRefreshing(false);
    }
  }, [selectedCategoryId, collectionFilter, priceOrder]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    let list = products.filter((item) => (item.stock ?? 0) > 0);

    if (selectedCategoryId !== null && collectionFilter !== 'all') {
      const selectedCatName = categories
        .find((c) => c.id_categoria === selectedCategoryId)
        ?.nome.toLowerCase();
      list = list.filter(
        (item) =>
          item.categoryId === selectedCategoryId ||
          (!!selectedCatName && item.category.toLowerCase() === selectedCatName),
      );
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q),
      );
    }

    if (priceOrder === 'lowest') {
      list = [...list].sort((a, b) => (a.priceValue ?? 0) - (b.priceValue ?? 0));
    } else if (priceOrder === 'highest') {
      list = [...list].sort((a, b) => (b.priceValue ?? 0) - (a.priceValue ?? 0));
    }

    return list;
  }, [products, search, selectedCategoryId, collectionFilter, priceOrder, categories]);

  const activeModalFilterCount =
    (collectionFilter !== 'all' ? 1 : 0) + (priceOrder !== 'default' ? 1 : 0);

  const openFilterModal = () => {
    setDraftCollection(collectionFilter);
    setDraftPriceOrder(priceOrder);
    setFilterModalOpen(true);
  };

  const applyModalFilters = () => {
    setCollectionFilter(draftCollection);
    setPriceOrder(draftPriceOrder);
    setFilterModalOpen(false);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const resetModalFilters = () => {
    setDraftCollection('all');
    setDraftPriceOrder('default');
  };

  const handleQuickAdd = async (item: ProductItem, event: GestureResponderEvent) => {
    if (!item.productId) return;

    const { pageX, pageY } = event.nativeEvent;
    cartAnimation.fly({
      startX: pageX,
      startY: pageY,
      image: item.image,
      quantity: 1,
    });

    try {
      await cartStore.add(
        {
          productId: item.productId,
          name: item.name,
          priceValue: item.priceValue,
          image: item.image,
          stock: item.stock,
        },
        1,
      );
    } catch (err) {
      Alert.alert('Erro', (err as Error).message || 'Não foi possível adicionar ao carrinho.');
    }
  };

  if (initialLoading) {
    return <LoadingState variant="catalog" message="Carregando catálogo..." safeTop />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        {/* Botão de AI Chat alinhado dentro do cabeçalho, oposto ao título "Catálogo" */}
        <PageHeader
          title="Catálogo"
          right={
            <Button
              icon="aiSparkle"
              iconSize={19}
              variant="primary"
              size="sm"
              accessibilityLabel="Abrir SukiBot IA"
              onPress={() => aiChatStore.open()}
            />
          }
        />

        {/* Caixa de pesquisa compacta verticalmente para exibir mais cards */}
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.muted} />
          <TextInput
            ref={searchInputRef}
            value={search}
            onChangeText={setSearch}
            onFocus={() => catalogSearchStore.setFocused(true)}
            onBlur={() => catalogSearchStore.setFocused(false)}
            placeholder="Buscar doces, trufas, sorvetes..."
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              hitSlop={8}
              onPress={() => setSearch('')}
              style={({ pressed }) => [styles.clearSearchBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="close" size={20} color={colors.brownDark} />
            </Pressable>
          )}
        </View>
      </View>

      {/* Barra única: [Filtros (modal)] | [Todos] [Categorias...] */}
      <View style={styles.filterBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Button
            title={activeModalFilterCount > 0 ? `Filtros (${activeModalFilterCount})` : 'Filtros'}
            icon="filter"
            variant={activeModalFilterCount > 0 ? 'brown' : 'neutral'}
            size="xs"
            onPress={openFilterModal}
          />

          <View style={styles.filterSeparator} />

          <ChipButton
            label="Todos"
            size="xs"
            active={selectedCategoryId === null}
            activeVariant="primary"
            onPress={() => setSelectedCategoryId(null)}
          />

          {categories.map((cat) => (
            <ChipButton
              key={cat.id_categoria}
              label={cat.nome}
              size="xs"
              active={selectedCategoryId === cat.id_categoria}
              activeVariant="primary"
              onPress={() => setSelectedCategoryId(cat.id_categoria)}
            />
          ))}
        </ScrollView>
      </View>

      {filtering ? (
        <LoadingState variant="catalog-grid" message="Atualizando produtos..." />
      ) : (
        <FlatList
          ref={listRef}
          data={filtered}
          keyExtractor={(item) => item.id}
          numColumns={2}
          keyboardShouldPersistTaps="handled"
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadData();
              }}
              tintColor={colors.pink}
            />
          }
          ListEmptyComponent={
            <View style={[surfaces.card, styles.emptyBox]}>
              <Icon name="searchEmpty" size={48} color={colors.muted} />
              <Text style={typography.sectionTitle}>
                {error ? 'Erro ao carregar catálogo' : 'Nenhum produto encontrado'}
              </Text>
              <Text style={[typography.body, styles.centerText]}>
                {error || 'Tente buscar por outro termo ou alterar os filtros.'}
              </Text>
              {error ? (
                <Button
                  title="Tentar novamente"
                  variant="primary"
                  size="sm"
                  onPress={() => void loadData()}
                />
              ) : (
                (search.length > 0 ||
                  selectedCategoryId !== null ||
                  activeModalFilterCount > 0) && (
                  <Button
                    title="Limpar filtros"
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      setSearch('');
                      setSelectedCategoryId(null);
                      setCollectionFilter('all');
                      setPriceOrder('default');
                    }}
                  />
                )
              )}
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Pressable onPress={() => router.push(`/product/${item.id}`)}>
                <View style={styles.imageFrame}>
                  <View style={styles.imageWrap}>
                    <ProductImage
                      uri={item.image}
                      style={styles.image}
                      resizeMode="cover"
                      placeholderSize={46}
                    />
                  </View>
                </View>

                <View style={styles.titleWrap}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </Pressable>

              {/* Preço à esquerda e botão de adicionar ao lado dele */}
              <View style={styles.priceActionRow}>
                <Text
                  style={[typography.price, styles.cardPrice]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {item.price}
                </Text>

                <Button
                  title={isTablet ? 'Comprar' : undefined}
                  icon="cartAdd"
                  iconSize={18}
                  accessibilityLabel={`Comprar ${item.name}`}
                  variant="primary"
                  size="sm"
                  borderRadius={10}
                  onPress={(event) => handleQuickAdd(item, event)}
                />
              </View>
            </View>
          )}
        />
      )}

      {/* Modal de filtros */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFilterModalOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <Text style={typography.pageTitle}>Filtros</Text>
              <Button
                icon="close"
                variant="neutral"
                size="sm"
                accessibilityLabel="Fechar filtros"
                onPress={() => setFilterModalOpen(false)}
              />
            </View>

            <View style={styles.modalSection}>
              <SectionTitle title="Destaques" />
              <View style={styles.modalChipsWrap}>
                {COLLECTION_OPTIONS.map((opt) => (
                  <ChipButton
                    key={opt.value}
                    label={opt.label}
                    active={draftCollection === opt.value}
                    activeVariant="primary"
                    onPress={() => setDraftCollection(opt.value)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.modalSection}>
              <SectionTitle title="Ordenar por preço" />
              <View style={styles.modalChipsWrap}>
                {PRICE_ORDER_OPTIONS.map((opt) => (
                  <ChipButton
                    key={opt.value}
                    label={opt.label}
                    active={draftPriceOrder === opt.value}
                    activeVariant="brown"
                    onPress={() => setDraftPriceOrder(opt.value)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Limpar"
                variant="neutral"
                size="lg"
                onPress={resetModalFilters}
              />
              <Button
                title="Aplicar"
                variant="primary"
                size="lg"
                onPress={applyModalFilters}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, gap: 6 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingLeft: 12,
    paddingRight: 5,
    height: 38,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.borderPink,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.brownDark,
    paddingVertical: 0,
  },
  clearSearchBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.tactileLightBottom,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBarWrap: {
    paddingBottom: 8,
  },
  chipsRow: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  filterSeparator: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
    marginHorizontal: 2,
  },
  listContent: { paddingHorizontal: 12, paddingBottom: 92, gap: 10 },
  row: { gap: 10 },
  card: {
    ...surfaces.card,
    flex: 1,
    borderRadius: 16,
    padding: 0,
    overflow: 'hidden',
  },
  imageFrame: {
    padding: 4,
    paddingBottom: 0,
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  titleWrap: {
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  cardTitle: { ...typography.cardTitle, fontSize: 13.5, lineHeight: 17, minHeight: 34 },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
  },
  cardPrice: {
    flex: 1,
    minWidth: 0,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 28,
    gap: 10,
    padding: 24,
  },
  centerText: { textAlign: 'center' },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(32, 22, 19, 0.38)',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 18,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalSection: {
    gap: 10,
  },
  modalChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
});
