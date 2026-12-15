import { useCallback, useEffect, useState } from 'react';

import { useLoginMethods } from '@/hooks/useLoginMethods';

type GoogleCodeResponse = {
  code?: string;
  error?: string;
  error_description?: string;
};

type GoogleCodeClient = {
  requestCode: () => void;
};

type GoogleAccounts = {
  oauth2: {
    initCodeClient: (config: {
      client_id: string;
      scope: string;
      ux_mode: 'popup' | 'redirect';
      callback: (response: GoogleCodeResponse) => void;
      error_callback?: (error: { type: string }) => void;
    }) => GoogleCodeClient;
  };
};

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccounts;
    };
  }
}

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let googleScriptPromise: Promise<void> | null = null;

const loadGoogleScript = (): Promise<void> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google auth is only available in browser'));
  }

  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  if (googleScriptPromise) {
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_SCRIPT_SRC}"]`
    );
    if (existingScript && window.google?.accounts?.oauth2) {
      resolve();
      return;
    }

    const script = existingScript || document.createElement('script');
    script.src = GOOGLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;

    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google auth script'));

    if (!existingScript) {
      document.head.appendChild(script);
    }
  });

  return googleScriptPromise;
};

export const useGoogleAuth = () => {
  // Unconfigured means this deployment does not offer Google login - the button
  // is hidden rather than shown broken. Only a genuine failure fills initError.
  const googleClientId = useLoginMethods().google.clientId;
  const isConfigured = Boolean(googleClientId);
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    loadGoogleScript()
      .then(() => {
        if (!mounted) return;
        setIsReady(true);
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        setInitError(error instanceof Error ? error.message : 'Google auth initialization failed');
      });

    return () => {
      mounted = false;
    };
  }, []);

  const requestAuthCode = useCallback(
    (handlers: { onSuccess: (code: string) => void; onError?: (message: string) => void }) => {
      const clientId = googleClientId;
      if (!clientId) {
        const message = 'Google login is not available right now.';
        setInitError(message);
        handlers.onError?.(message);
        return;
      }

      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        const message = 'Google auth SDK is not ready';
        setInitError(message);
        handlers.onError?.(message);
        return;
      }

      const codeClient = oauth2.initCodeClient({
        client_id: clientId,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: (response: GoogleCodeResponse) => {
          if (!response?.code) {
            const message =
              response?.error_description || response?.error || 'Google auth code was not returned';
            handlers.onError?.(message);
            return;
          }

          handlers.onSuccess(response.code);
        },
        error_callback: (error: { type: string }) => {
          handlers.onError?.(`Google popup error: ${error.type}`);
        },
      });

      codeClient.requestCode();
    },
    [googleClientId]
  );

  return {
    isConfigured,
    isReady,
    initError,
    requestAuthCode,
  };
};
