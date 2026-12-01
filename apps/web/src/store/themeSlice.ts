import { createSlice } from '@reduxjs/toolkit';

const themeSlice = createSlice({
  name: 'theme',
  initialState: { dark: localStorage.getItem('theme') === 'dark' },
  reducers: {
    toggle: (state) => {
      const next = !state.dark;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', next);
      state.dark = next;
    },
  },
});

export const { toggle } = themeSlice.actions;
export default themeSlice.reducer;
