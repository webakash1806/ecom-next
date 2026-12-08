'use client';

import type { ReactNode } from 'react';

import ErrorBoundary from '@/components/ErrorBoundary';
import { StoreProvider } from '@/store/StoreProvider';

import { LenisProvider } from './LenisProvider';

interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders = ({ children }: AppProvidersProps) => {
  return (
    <StoreProvider>
      <ErrorBoundary>
        <LenisProvider>{children}</LenisProvider>
      </ErrorBoundary>
    </StoreProvider>
  );
};
