import { apiFetch } from './api';
import { ProductItem } from '../interfaces/home';

/** Produto no formato da API NestJS (mesmos nomes de coluna do banco). */
export interface ApiProduct {
  id_produto: number;
  nome: string;
  descricao?: string | null;
  preco: number | string;
  quantidade?: number;
  imagem?: string | null;
  id_categoria?: number | null;
  categorias?: { id_categoria: number; nome: string } | null;
}

export interface ApiCategory {
  id_categoria: number;
  nome: string;
  descricao?: string | null;
}

export type ProductSortFilter = 'novos' | 'menor-preco' | 'maior-preco';

export interface ProductFilters {
  categoria?: number;
  query?: string;
  filtro?: ProductSortFilter;
  minPreco?: number;
  maxPreco?: number;
}

export function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export function toProductItem(item: ApiProduct): ProductItem {
  const priceValue = typeof item.preco === 'number' ? item.preco : parseFloat(String(item.preco));
  const safePrice = Number.isFinite(priceValue) ? priceValue : 0;
  return {
    id: String(item.id_produto),
    productId: item.id_produto,
    name: item.nome || 'Produto',
    description: item.descricao || '',
    price: formatBRL(safePrice),
    priceValue: safePrice,
    stock: item.quantidade ?? 0,
    image: item.imagem || '',
    category: item.categorias?.nome || '',
    categoryId: item.id_categoria ?? item.categorias?.id_categoria ?? null,
  };
}

export const productService = {
  async getProducts(filters: ProductFilters = {}): Promise<ProductItem[]> {
    const data = await apiFetch<ApiProduct[]>('/produtos', {
      method: 'GET',
      anonymous: true,
      params: {
        categoria: filters.categoria,
        query: filters.query,
        filtro: filters.filtro,
        minPreco: filters.minPreco,
        maxPreco: filters.maxPreco,
      },
    });
    return Array.isArray(data) ? data.map(toProductItem) : [];
  },

  async getById(id: string | number): Promise<ProductItem> {
    const data = await apiFetch<ApiProduct>(`/produtos/${id}`, {
      method: 'GET',
      anonymous: true,
    });
    return toProductItem(data);
  },

  async getBestSellers(): Promise<ProductItem[]> {
    const data = await apiFetch<ApiProduct[]>('/produtos/mais-vendidos', { anonymous: true });
    return Array.isArray(data) ? data.map(toProductItem) : [];
  },

  async getNewArrivals(): Promise<ProductItem[]> {
    const data = await apiFetch<ApiProduct[]>('/produtos/novos', { anonymous: true });
    return Array.isArray(data) ? data.map(toProductItem) : [];
  },

  async getCategories(): Promise<ApiCategory[]> {
    const data = await apiFetch<ApiCategory[]>('/produtos/categorias', { anonymous: true });
    return Array.isArray(data) ? data : [];
  },
};
