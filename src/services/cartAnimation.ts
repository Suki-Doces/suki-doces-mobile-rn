import { Dimensions } from 'react-native';

export interface Point {
  x: number;
  y: number;
}

export interface FlyingCartItem {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  image?: string;
  quantity: number;
}

type ItemsListener = () => void;
type PulseListener = () => void;

let cartTarget: Point | null = null;
let flyingItems: FlyingCartItem[] = [];
const itemListeners = new Set<ItemsListener>();
const pulseListeners = new Set<PulseListener>();

function emitItems() {
  itemListeners.forEach((l) => l());
}

function getFallbackTarget(): Point {
  const { width, height } = Dimensions.get('window');
  // 3ª coluna (Carrinho) do hover-nav centralizado na parte inferior
  const navWidth = Math.min(width * 0.92, 360);
  const navLeft = (width - navWidth) / 2;
  const colWidth = navWidth / 4;
  return {
    x: navLeft + colWidth * 2.5,
    y: height - 56,
  };
}

export const cartAnimation = {
  getItems: () => flyingItems,

  subscribeItems(listener: ItemsListener) {
    itemListeners.add(listener);
    return () => {
      itemListeners.delete(listener);
    };
  },

  subscribePulse(listener: PulseListener) {
    pulseListeners.add(listener);
    return () => {
      pulseListeners.delete(listener);
    };
  },

  registerTarget(x: number, y: number) {
    if (Number.isFinite(x) && Number.isFinite(y) && x > 0 && y > 0) {
      cartTarget = { x, y };
    }
  },

  fly(input: {
    startX?: number;
    startY?: number;
    image?: string;
    quantity?: number;
    target?: Point | null;
  }) {
    const { width, height } = Dimensions.get('window');
    const dest = input.target ?? cartTarget ?? getFallbackTarget();
    const startX =
      typeof input.startX === 'number' && Number.isFinite(input.startX) && input.startX > 0
        ? input.startX
        : width / 2;
    const startY =
      typeof input.startY === 'number' && Number.isFinite(input.startY) && input.startY > 0
        ? input.startY
        : height * 0.5;

    const item: FlyingCartItem = {
      id: `fly-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      startX,
      startY,
      endX: dest.x,
      endY: dest.y,
      image: input.image,
      quantity: input.quantity ?? 1,
    };

    flyingItems = [...flyingItems, item];
    emitItems();
  },

  complete(id: string) {
    flyingItems = flyingItems.filter((item) => item.id !== id);
    emitItems();
    pulseListeners.forEach((l) => l());
  },
};
