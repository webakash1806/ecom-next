export type OAuthProvider = 'apple' | 'facebook';

export interface OAuthPopupMessage {
  type: 'oauth-login-code';
  provider: OAuthProvider;
  code?: string;
  error?: string;
  state?: string;
}

export const createOauthState = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const openOAuthPopup = ({
  url,
  provider,
  expectedState,
}: {
  url: string;
  provider: OAuthProvider;
  expectedState?: string;
}): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('OAuth login is only available in the browser'));
      return;
    }

    const popup = window.open(
      url,
      `${provider}-oauth-login`,
      'width=560,height=720,menubar=no,toolbar=no,location=no,status=no,scrollbars=yes,resizable=yes'
    );

    if (!popup) {
      reject(new Error('Unable to open the login window'));
      return;
    }

    let settled = false;
    const closePoll = window.setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('Login window was closed before sign in completed'));
      }
    }, 400);

    const cleanup = () => {
      window.removeEventListener('message', handleMessage);
      window.clearInterval(closePoll);
      if (!popup.closed) {
        popup.close();
      }
    };

    const finishWithError = (message: string) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    };

    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin) {
        return;
      }

      const payload = event.data as OAuthPopupMessage | undefined;
      if (!payload || payload.type !== 'oauth-login-code' || payload.provider !== provider) {
        return;
      }

      if (expectedState && payload.state && payload.state !== expectedState) {
        finishWithError('OAuth state mismatch');
        return;
      }

      if (payload.error) {
        finishWithError(payload.error);
        return;
      }

      if (!payload.code) {
        finishWithError('OAuth provider did not return an authorization code');
        return;
      }

      if (settled) return;
      settled = true;
      cleanup();
      resolve(payload.code);
    };

    window.addEventListener('message', handleMessage);
  });
};
