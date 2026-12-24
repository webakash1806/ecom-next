import { type Middleware, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { trackApiAction } from '@/lib/tracking';

import { appApi } from './api/appApi';
import { authReducer } from './slices/authSlice';
import { DEFAULT_CURRENCY, currencyReducer } from './slices/currencySlice';
import { uiReducer } from './slices/uiSlice';

const trackingMiddleware: Middleware = () => (next) => (action) => {
  const result = next(action);
  try {
    trackApiAction(action);
  } catch (error) {
    // Tracking must never break the shop.
    console.error('Tracking failed', error);
  }
  return result;
};

export const store = configureStore({
  reducer: {
    [appApi.reducerPath]: appApi.reducer,
    auth: authReducer,
    currency: currencyReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(appApi.middleware, trackingMiddleware),
  devTools: process.env.NODE_ENV !== 'production',
});

setupListeners(store.dispatch);

/**
 * What the server drew: nobody signed in, prices in INR. React compares the page with this
 * first, then switches to the saved sign-in and currency already in the store.
 */
export const serverState = {
  ...store.getState(),
  auth: { user: null },
  currency: { code: DEFAULT_CURRENCY },
};

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
