import { createSlice } from '@reduxjs/toolkit';

const langSlice = createSlice({
  name: 'lang',
  initialState: { lang: localStorage.getItem('lang') || 'es' },
  reducers: {
    setLang: (state, action) => {
      localStorage.setItem('lang', action.payload);
      state.lang = action.payload;
    },
  },
});

export const { setLang } = langSlice.actions;
export default langSlice.reducer;
