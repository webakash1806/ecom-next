'use client';

import { Suspense } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';

import Footer from '@/components/Footer';
import Header from '@/components/Header';
import AuthLayout from '@/components/auth/AuthLayout';
import {
  type AuthFlowSource,
  type AuthMethod,
  buildAuthSearch,
  getAuthenticatedUser,
  needsAccountSetup,
  normalizeAuthReturnTo,
} from '@/helpers/auth.helpers';
import { useHydrated } from '@/hooks/useHydrated';
import { lazy } from '@/lib/lazy';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';

const LoginForm = lazy(() =>
  import('@/components/auth/LoginForm').then((module) => ({ default: module.LoginForm }))
);
const RegisterForm = lazy(() =>
  import('@/components/auth/RegisterForm').then((module) => ({ default: module.RegisterForm }))
);
const VerificationForm = lazy(() =>
  import('@/components/auth/VerificationForm').then((module) => ({
    default: module.VerificationForm,
  }))
);

const AuthPanelFallback = () => (
  <div className="flex min-h-[24rem] items-center justify-center text-sm font-medium text-slate-500">
    Loading...
  </div>
);

const Auth = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const reduxUser = useAppSelector(selectUser);
  const hydrated = useHydrated();
  const authenticatedUser = reduxUser ?? (hydrated ? getAuthenticatedUser() : null);
  const returnTo = normalizeAuthReturnTo(searchParams.get('returnTo'));
  const methodParam = searchParams.get('method');
  const sourceParam = searchParams.get('source');
  const method: AuthMethod =
    methodParam === 'register' || methodParam === 'verify' ? methodParam : 'login';
  const source: AuthFlowSource | null = sourceParam === 'register' ? 'register' : null;
  const isAuthenticated = Boolean(authenticatedUser);
  const requiresVerification = isAuthenticated && needsAccountSetup(authenticatedUser);

  const setMethod = (newMethod: AuthMethod, options?: { source?: AuthFlowSource | null }) => {
    setSearchParams(
      new URLSearchParams(
        buildAuthSearch(newMethod, {
          returnTo,
          source: options?.source ?? null,
        })
      ),
      { replace: true }
    );
  };

  if (!isAuthenticated && method === 'verify') {
    // Wait for the saved sign-in before deciding that there is none.
    if (!hydrated) return <AuthPanelFallback />;
    return <Navigate to={`/auth${buildAuthSearch('login', { returnTo })}`} replace />;
  }

  if (isAuthenticated && requiresVerification && method !== 'verify') {
    return <Navigate to={`/auth${buildAuthSearch('verify', { returnTo })}`} replace />;
  }

  if (isAuthenticated && !requiresVerification) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <AuthLayout showShowcase fullScreen>
          <Suspense fallback={<AuthPanelFallback />}>
            {method === 'verify' && authenticatedUser ? (
              <VerificationForm
                user={authenticatedUser}
                initialMessage={
                  source === 'register'
                    ? 'Registration successful. Verification OTP has been sent to your email and phone.'
                    : null
                }
              />
            ) : method === 'register' ? (
              <RegisterForm
                onToggleForm={() => setMethod('login')}
                onRequireVerification={() => setMethod('verify', { source: 'register' })}
              />
            ) : (
              <LoginForm onToggleForm={() => setMethod('register')} />
            )}
          </Suspense>
        </AuthLayout>
      </main>
      <Footer />
    </div>
  );
};

export default Auth;
