import type { ProductItem } from '@/interfaces/home';
import { persistentStorage } from '@/lib/persistentStorage';
import { cartService, EMPTY_CART, type Cart, type CartLine } from './cartService';
import { formatBRL } from './productService';
import { sessionStore, type Session } from './session';

const GUEST_CART_KEY = 'suki_guest_cart';

function adminCartKey(adminId: number): string {
  return `suki_admin_cart_${adminId}`;
}

function accountKeyOf(session: Session | null): string | null {
  if (!session) return null;
  return `${session.user.nivel}:${session.user.id}`;
}

function isAdminSession(session: Session | null): session is Session {
  return session?.user.nivel === 'admin';
}

interface StoredLocalItem {
  id: number;
  productId: number;
  name: string;
  priceValue: number;
  image: string;
  stock?: number;
  quantity: number;
}

export interface AddCartProductInput {
  productId: number;
  name?: string;
  priceValue?: number;
  image?: string;
  stock?: number;
}

async function readLocalCart(key: string): Promise<StoredLocalItem[]> {
  try {
    const raw = await persistentStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalItem[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalCart(key: string, items: StoredLocalItem[]): Promise<void> {
  if (items.length === 0) {
    await persistentStorage.removeItem(key);
  } else {
    await persistentStorage.setItem(key, JSON.stringify(items));
  }
}

function buildLocalCart(items: StoredLocalItem[]): Cart {
  const lines: CartLine[] = items.map((item) => {
    const safePrice = Number.isFinite(item.priceValue) ? item.priceValue : 0;
    const total = Math.round(safePrice * item.quantity * 100) / 100;
    const product: ProductItem = {
      id: String(item.productId),
      productId: item.productId,
      name: item.name || 'Produto',
      description: '',
      price: formatBRL(safePrice),
      priceValue: safePrice,
      stock: item.stock,
      image: item.image || '',
      category: '',
    };
    return {
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      total,
      product,
    };
  });

  const subtotal = Math.round(lines.reduce((sum, l) => sum + l.total, 0) * 100) / 100;
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return {
    items: lines,
    subtotal,
    shipping: 0,
    total: subtotal,
    freeShipping: false,
    shippingCalculated: false,
    itemCount,
  };
}

function mergeLocalItem(
  list: StoredLocalItem[],
  input: AddCartProductInput,
  quantity: number,
): StoredLocalItem[] {
  const next = [...list];
  const existingIdx = next.findIndex((item) => item.productId === input.productId);

  if (existingIdx >= 0) {
    const existing = next[existingIdx];
    const maxStock = input.stock ?? existing.stock;
    const desired = existing.quantity + quantity;
    const nextQty =
      typeof maxStock === 'number' && maxStock > 0 ? Math.min(maxStock, desired) : desired;
    next[existingIdx] = {
      ...existing,
      quantity: nextQty,
      stock: maxStock,
      name: input.name || existing.name,
      priceValue: input.priceValue ?? existing.priceValue,
      image: input.image ?? existing.image,
    };
  } else {
    next.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      productId: input.productId,
      name: input.name || 'Produto',
      priceValue: input.priceValue ?? 0,
      image: input.image || '',
      stock: input.stock,
      quantity,
    });
  }

  return next;
}

let cart: Cart = EMPTY_CART;
let localKeyInMemory: string | null = null;
let localItemsInMemory: StoredLocalItem[] = [];
let syncPromise: Promise<Cart> | null = null;
let cartEpoch = 0;
let activeAccountKey: string | null = accountKeyOf(sessionStore.get());

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

async function loadLocalForKey(key: string): Promise<StoredLocalItem[]> {
  if (localKeyInMemory === key) {
    return localItemsInMemory;
  }
  const items = await readLocalCart(key);
  localKeyInMemory = key;
  localItemsInMemory = items;
  return items;
}

async function commitLocalForKey(key: string, next: StoredLocalItem[]): Promise<Cart> {
  localKeyInMemory = key;
  localItemsInMemory = next;
  cart = buildLocalCart(next);
  emit();
  await writeLocalCart(key, next);
  return cart;
}

/**
 * Limpa completamente o carrinho exibido e o carrinho de visitante ao deslogar,
 * impedindo que itens de uma conta vazem ou sincronizem em outra conta.
 */
async function clearOnLogout(): Promise<void> {
  cartEpoch += 1;
  activeAccountKey = null;
  syncPromise = null;
  localKeyInMemory = GUEST_CART_KEY;
  localItemsInMemory = [];
  cart = EMPTY_CART;
  emit();
  await persistentStorage.removeItem(GUEST_CART_KEY);
}

/**
 * Sincroniza os itens adicionados como visitante com a conta autenticada.
 * - Cliente: envia para `/carrinho/add` no servidor e carrega o carrinho oficial do cliente.
 * - Admin: mantém carrinho isolado localmente (`suki_admin_cart_${id}`), pois no backend
 *   `carrinho_itens.usuario_id` referencia apenas a tabela `usuario` (clientes), evitando
 *   colisão de IDs entre administradores e clientes.
 */
async function syncGuestCartToServer(): Promise<Cart> {
  const session = sessionStore.get();
  if (!session) {
    const items = await loadLocalForKey(GUEST_CART_KEY);
    cart = buildLocalCart(items);
    emit();
    return cart;
  }

  if (syncPromise) return syncPromise;

  const myEpoch = cartEpoch;
  const myAccountKey = accountKeyOf(session);

  syncPromise = (async () => {
    const pendingGuest = [...(await readLocalCart(GUEST_CART_KEY))];

    if (isAdminSession(session)) {
      const aKey = adminCartKey(session.user.id);
      let adminItems = await loadLocalForKey(aKey);

      if (pendingGuest.length > 0) {
        await persistentStorage.removeItem(GUEST_CART_KEY);
        for (const item of pendingGuest) {
          adminItems = mergeLocalItem(
            adminItems,
            {
              productId: item.productId,
              name: item.name,
              priceValue: item.priceValue,
              image: item.image,
              stock: item.stock,
            },
            item.quantity,
          );
        }
        await writeLocalCart(aKey, adminItems);
      }

      if (myEpoch === cartEpoch && accountKeyOf(sessionStore.get()) === myAccountKey) {
        localKeyInMemory = aKey;
        localItemsInMemory = adminItems;
        cart = buildLocalCart(adminItems);
        emit();
      }
      return cart;
    }

    // Conta de cliente: sincroniza itens de visitante com o servidor e limpa guest storage.
    if (pendingGuest.length > 0) {
      await persistentStorage.removeItem(GUEST_CART_KEY);
      if (localKeyInMemory === GUEST_CART_KEY) {
        localItemsInMemory = [];
      }

      for (const item of pendingGuest) {
        if (myEpoch !== cartEpoch || accountKeyOf(sessionStore.get()) !== myAccountKey) {
          return EMPTY_CART;
        }
        try {
          await cartService.add(item.productId, item.quantity);
        } catch {
          // Ignora item sem estoque no servidor.
        }
      }
    }

    if (myEpoch !== cartEpoch || accountKeyOf(sessionStore.get()) !== myAccountKey) {
      return EMPTY_CART;
    }

    try {
      const serverCart = await cartService.get();
      if (myEpoch === cartEpoch && accountKeyOf(sessionStore.get()) === myAccountKey) {
        cart = serverCart;
        emit();
      }
    } catch {
      // Mantém último estado conhecido em caso de falha temporária de rede.
    }
    return cart;
  })().finally(() => {
    syncPromise = null;
  });

  return syncPromise;
}

export const cartStore = {
  get: () => cart,

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  clearOnLogout,

  async refresh(destination?: { estado?: string; cidade?: string }): Promise<Cart> {
    const session = sessionStore.get();
    const myEpoch = cartEpoch;
    const myAccountKey = accountKeyOf(session);

    if (!session) {
      const items = await loadLocalForKey(GUEST_CART_KEY);
      if (myEpoch === cartEpoch && !sessionStore.get()) {
        cart = buildLocalCart(items);
        emit();
      }
      return cart;
    }

    if (isAdminSession(session)) {
      const aKey = adminCartKey(session.user.id);
      const items = await loadLocalForKey(aKey);
      if (myEpoch === cartEpoch && accountKeyOf(sessionStore.get()) === myAccountKey) {
        cart = buildLocalCart(items);
        emit();
      }
      return cart;
    }

    if (syncPromise) {
      await syncPromise;
    }
    if (myEpoch !== cartEpoch || accountKeyOf(sessionStore.get()) !== myAccountKey) {
      return cart;
    }

    const serverCart = await cartService.get(destination);
    if (myEpoch === cartEpoch && accountKeyOf(sessionStore.get()) === myAccountKey) {
      cart = serverCart;
      emit();
    }
    return cart;
  },

  syncGuestCart: syncGuestCartToServer,

  async add(productOrId: number | AddCartProductInput, quantity: number): Promise<Cart> {
    const input: AddCartProductInput =
      typeof productOrId === 'number' ? { productId: productOrId } : productOrId;
    const session = sessionStore.get();

    if (session && !isAdminSession(session)) {
      await cartService.add(input.productId, quantity);
      return cartStore.refresh();
    }

    const key = isAdminSession(session) ? adminCartKey(session.user.id) : GUEST_CART_KEY;
    const current = await loadLocalForKey(key);
    const next = mergeLocalItem(current, input, quantity);
    return commitLocalForKey(key, next);
  },

  async setQuantity(itemId: number, quantity: number): Promise<Cart> {
    const session = sessionStore.get();

    if (session && !isAdminSession(session)) {
      await cartService.setQuantity(itemId, quantity);
      return cartStore.refresh();
    }

    const key = isAdminSession(session) ? adminCartKey(session.user.id) : GUEST_CART_KEY;
    const current = [...(await loadLocalForKey(key))];
    const idx = current.findIndex((item) => item.id === itemId);
    if (idx >= 0) {
      current[idx] = { ...current[idx], quantity };
      return commitLocalForKey(key, current);
    }
    return cart;
  },

  async remove(itemId: number): Promise<Cart> {
    const session = sessionStore.get();

    if (session && !isAdminSession(session)) {
      await cartService.remove(itemId);
      return cartStore.refresh();
    }

    const key = isAdminSession(session) ? adminCartKey(session.user.id) : GUEST_CART_KEY;
    const current = (await loadLocalForKey(key)).filter((item) => item.id !== itemId);
    return commitLocalForKey(key, current);
  },

  async clear(): Promise<Cart> {
    const session = sessionStore.get();

    if (session && !isAdminSession(session)) {
      await cartService.clear();
      return cartStore.refresh();
    }

    const key = isAdminSession(session) ? adminCartKey(session.user.id) : GUEST_CART_KEY;
    return commitLocalForKey(key, []);
  },

  reset() {
    cartEpoch += 1;
    cart = EMPTY_CART;
    emit();
  },
};

// Reage apenas a mudanças reais de conta (`admin:1` <-> `cliente:1` <-> visitante).
sessionStore.subscribe(() => {
  const session = sessionStore.get();
  const nextAccountKey = accountKeyOf(session);

  if (nextAccountKey === activeAccountKey) {
    if (nextAccountKey === null && localKeyInMemory === null) {
      void cartStore.refresh();
    }
    return;
  }

  if (nextAccountKey !== null) {
    // Entrou ou trocou de conta: limpa o estado em memória imediatamente antes de carregar a nova conta.
    cartEpoch += 1;
    activeAccountKey = nextAccountKey;
    cart = EMPTY_CART;
    emit();
    void syncGuestCartToServer();
  } else {
    // Saiu de uma conta autenticada: limpa completamente o carrinho.
    void clearOnLogout();
  }
});
