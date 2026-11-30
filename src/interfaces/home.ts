export type QuickTab = 'bestsellers' | 'releases';

export type PartnerIconName = 'truck' | 'headset' | 'store';

export interface PartnerFeature {
  icon: PartnerIconName;
  title: string;
  description: string;
}

export interface ProductItem {
  id: string;
  productId?: number;
  name: string;
  description: string;
  price: string;
  priceValue?: number;
  stock?: number;
  image: string;
  category: string;
  categoryId?: number | null;
}

export interface CarouselProduct {
  id: string;
  productId?: number;
  rankLabel: string;
  name: string;
  price: string;
  priceValue?: number;
  stock?: number;
  image?: string;
}

export interface QuickProduct {
  id: string;
  productId?: number;
  name: string;
  price: string;
  priceValue?: number;
  stock?: number;
  image?: string;
  tab: QuickTab;
}

export interface IceCreamStep {
  id: string;
  title: string;
  description: string;
}
