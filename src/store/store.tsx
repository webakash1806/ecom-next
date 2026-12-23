import { type Middleware, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { trackApiAction } from '@/lib/tracking';

import { appApi } from './api/appApi';
import { authReducer } from './slices/authSlice';
import { currencyReducer } from './slices/currencySlice';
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

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
