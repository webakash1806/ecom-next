import { env } from '@/config/env';
import { createOauthState, openOAuthPopup } from '@/helpers/oauth.helpers';

const FACEBOOK_GRAPH_VERSION = 'v21.0';

export const useFacebookAuth = () => {
  // Unconfigured is not an error - it means this deployment does not offer
  // Facebook login, so the button is hidden rather than shown broken beside a
  // message about env vars that means nothing to a shopper.
  const isConfigured = Boolean(env.VITE_FACEBOOK_APP_ID && env.VITE_FACEBOOK_REDIRECT_URI);
  const isReady = isConfigured;
  const initError: string | null = null;

  const requestAuthCode = async ({
    onSuccess,
    onError,
  }: {
    onSuccess: (code: string) => void;
    onError?: (message: string) => void;
  }) => {
    const appId = env.VITE_FACEBOOK_APP_ID;
    const redirectURI = env.VITE_FACEBOOK_REDIRECT_URI;

    if (!appId || !redirectURI) {
      const message = 'Facebook login is not available right now.';
      onError?.(message);
      return;
    }

    const state = createOauthState();
    const authUrl = new URL(`https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth`);
    authUrl.searchParams.set('client_id', appId);
    authUrl.searchParams.set('redirect_uri', redirectURI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'email,public_profile');
    authUrl.searchParams.set('state', state);

    try {
      const code = await openOAuthPopup({
        url: authUrl.toString(),
        provider: 'facebook',
        expectedState: state,
      });
      onSuccess(code);
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Facebook login failed');
    }
  };

  return {
    isConfigured,
    isReady,
    initError,
    requestAuthCode,
  };
};
