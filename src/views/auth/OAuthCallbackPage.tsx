'use client';

import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const OAuthCallbackPage = () => {
  const navigate = useNavigate();
  const { provider } = useParams<{ provider: 'apple' | 'facebook' }>();

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const code = searchParams.get('code') ?? undefined;
    const error = searchParams.get('error_description') ?? searchParams.get('error') ?? undefined;
    const state = searchParams.get('state') ?? undefined;

    if (window.opener && !window.opener.closed) {
      window.opener.postMessage(
        {
          type: 'oauth-login-code',
          provider: provider ?? 'facebook',
          code,
          error,
          state,
        },
        window.location.origin
      );
      window.close();
      return;
    }

    const timeout = window.setTimeout(() => {
      navigate('/auth?method=login', { replace: true });
    }, 1500);

    return () => window.clearTimeout(timeout);
  }, [navigate, provider]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-xl border bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-semibold">Completing sign in</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          You can close this window if it does not close automatically.
        </p>
      </div>
    </div>
  );
};

export default OAuthCallbackPage;
