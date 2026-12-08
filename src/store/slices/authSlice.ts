import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type AuthUser, getAuthenticatedUser } from '@/helpers/auth.helpers';

export interface AuthState {
  user: AuthUser | null;
}

const initialState: AuthState = {
  user: getAuthenticatedUser(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<AuthUser | null>) => {
      state.user = action.payload;
    },
    clearUser: (state) => {
      state.user = null;
    },
  },
});

export const { clearUser, setUser } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectUser = (state: { auth: AuthState }): AuthUser | null => state.auth.user;
