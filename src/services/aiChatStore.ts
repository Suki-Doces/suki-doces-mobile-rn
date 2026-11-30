type Listener = () => void;

let isOpen = false;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export const aiChatStore = {
  get: () => isOpen,

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  open() {
    if (isOpen) return;
    isOpen = true;
    emit();
  },

  close() {
    if (!isOpen) return;
    isOpen = false;
    emit();
  },
};
