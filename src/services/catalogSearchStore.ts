type Listener = () => void;

interface CatalogSearchState {
  focusRequestId: number;
  isFocused: boolean;
  hasQuery: boolean;
}

let state: CatalogSearchState = {
  focusRequestId: 0,
  isFocused: false,
  hasQuery: false,
};

const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

/** Coordena o botão "Procurar" do BottomNavigation com o TextInput de busca do Catálogo. */
export const catalogSearchStore = {
  get: () => state,

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  requestFocus() {
    state = { ...state, focusRequestId: Date.now(), isFocused: true };
    emit();
  },

  consumeFocusRequest(id: number) {
    if (state.focusRequestId === id) {
      state = { ...state, focusRequestId: 0 };
      emit();
    }
  },

  setFocused(isFocused: boolean) {
    if (state.isFocused === isFocused) return;
    state = { ...state, isFocused };
    emit();
  },

  setHasQuery(hasQuery: boolean) {
    if (state.hasQuery === hasQuery) return;
    state = { ...state, hasQuery };
    emit();
  },

  reset() {
    if (!state.isFocused && !state.hasQuery && state.focusRequestId === 0) return;
    state = { focusRequestId: 0, isFocused: false, hasQuery: false };
    emit();
  },
};
