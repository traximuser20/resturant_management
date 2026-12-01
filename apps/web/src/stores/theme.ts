import { create } from 'zustand';

export const useThemeStore = create<{ dark: boolean; toggle: () => void }>((set, get) => ({
  dark: localStorage.getItem('theme') === 'dark',
  toggle: () => {
    const next = !get().dark;
    localStorage.setItem('theme', next ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', next);
    set({ dark: next });
  },
}));
