import type { RootState } from '../store';
import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { STORAGE_KEYS } from '@/config/constants';

/**
 * The active display currency.
 *
 * Prices are stored in INR on the server; this is only the currency the shopper is
 * shown, sent as the X-Currency header and echoed back on every priced response.
 *
 * It lives in the store rather than being read from localStorage at each call site.
 * localStorage is not reactive: components that read it directly never re-render when
 * it changes, so RTK Query cache keys built from it never varied and effects keyed on
 * it never re-ran. localStorage is still written, but purely for persistence across
 * reloads and for the axios interceptor, which runs outside React.
 */

export const DEFAULT_CURRENCY = 'INR';

export interface CurrencyState {
  code: string;
}

const readStoredCurrency = (): string => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.CURRENCY)?.trim().toUpperCase();
    return stored || DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
};

const initialState: CurrencyState = {
  code: readStoredCurrency(),
};

const currencySlice = createSlice({
  name: 'currency',
  initialState,
  reducers: {
    setCurrency: (state, action: PayloadAction<string>) => {
      const next = action.payload.trim().toUpperCase() || DEFAULT_CURRENCY;
      if (state.code === next) {
        return;
      }
      state.code = next;
      try {
        // Persisted so a reload keeps the choice, and so the axios interceptor - which
        // runs outside React and cannot read the store - can set the X-Currency header.
        window.localStorage.setItem(STORAGE_KEYS.CURRENCY, next);
        // Also set in app/layout.tsx when a page opens. It hides prices the server sent in rupees.
        document.documentElement.toggleAttribute('data-foreign-currency', next !== DEFAULT_CURRENCY);
      } catch {
        // Storage unavailable (private mode, quota). The in-memory choice still applies
        // for this session; only persistence is lost.
      }
    },
  },
});

export const { setCurrency } = currencySlice.actions;
export const currencyReducer = currencySlice.reducer;

export const selectCurrency = (state: RootState): string => state.currency.code;
