import { useEffect, useState } from 'react';

import { createOauthState } from '@/helpers/oauth.helpers';
import { useLoginMethods } from '@/hooks/useLoginMethods';

type AppleAuthResponse = {
  authorization?: {
    code?: string;
    id_token?: string;
    state?: string;
  };
  error?: string;
};

type AppleAuthClient = {
  init: (config: {
    clientId: string;
    scope: string;
    redirectURI: string;
    usePopup?: boolean;
    state?: string;
  }) => void;
  signIn: () => Promise<AppleAuthResponse>;
};

type AppleAuthGlobal = {
  auth: AppleAuthClient;
};

declare global {
  interface Window {
    AppleID?: AppleAuthGlobal;
  }
}

const APPLE_SCRIPT_SRC =
  'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';

let appleScriptPromise: Promise<void> | null = null;

const loadAppleScript = (): Promise<void> => {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Apple auth is only available in the browser'));
  }

  if (window.AppleID?.auth) {
    return Promise.resolve();
  }

  if (appleScriptPromise) {
    return appleScriptPromise;
  }

  appleScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${APPLE_SCRIPT_SRC}"]`
    );
    if (existingScript && window.AppleID?.auth) {
      resolve();
      return;
    }

    const script = existingScript || document.createElement('script');
    script.src = APPLE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;

    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Apple sign-in script'));

    if (!existingScript) {
      document.head.appendChild(script);
    }
  });

  return appleScriptPromise;
};

export const useAppleAuth = () => {
  // Unconfigured is not an error - it means this deployment does not offer
  // Apple login, so the button is hidden rather than shown disabled beside a
  // message about env vars that means nothing to a shopper. A genuine failure
  // once configured (the SDK blocked, init rejected) still fills initError.
  const { clientId: appleClientId, redirectUri: appleRedirectUri } = useLoginMethods().apple;
  const isConfigured = Boolean(appleClientId && appleRedirectUri);
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const clientId = appleClientId;
    const redirectURI = appleRedirectUri;

    if (!clientId || !redirectURI) {
      return () => {
        mounted = false;
      };
    }

    loadAppleScript()
      .then(() => {
        if (!mounted) return;
        setIsReady(true);
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        setInitError(error instanceof Error ? error.message : 'Apple auth initialization failed');
      });

    return () => {
      mounted = false;
    };
  }, [appleClientId, appleRedirectUri]);

  const requestAuthCode = async ({
    onSuccess,
    onError,
  }: {
    onSuccess: (code: string) => void;
    onError?: (message: string) => void;
  }) => {
    const clientId = appleClientId;
    const redirectURI = appleRedirectUri;
    if (!clientId || !redirectURI) {
      const message = 'Apple login is not available right now.';
      setInitError(message);
      onError?.(message);
      return;
    }

    const appleAuth = window.AppleID?.auth;
    if (!appleAuth) {
      const message = 'Apple auth SDK is not ready';
      setInitError(message);
      onError?.(message);
      return;
    }

    try {
      const state = createOauthState();
      appleAuth.init({
        clientId,
        scope: 'name email',
        redirectURI,
        usePopup: true,
        state,
      });

      const response = await appleAuth.signIn();
      const code = response.authorization?.code;
      if (!code) {
        const message = 'Apple login did not return an authorization code';
        onError?.(message);
        return;
      }

      onSuccess(code);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Apple login failed');
    }
  };

  return {
    isConfigured,
    isReady,
    initError,
    requestAuthCode,
  };
};
