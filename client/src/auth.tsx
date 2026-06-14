import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { setAccessTokenProvider } from './api';

type SoulSeerAuth = {
  isAuthenticated: boolean;
  isLoading: boolean;
  userName?: string;
  login: () => void;
  logout: () => void;
};

const AuthContext = createContext<SoulSeerAuth>({
  isAuthenticated: false,
  isLoading: false,
  login: () => undefined,
  logout: () => undefined
});

function AuthBridge({ children }: { children: React.ReactNode }) {
  const auth = useAuth0();

  useEffect(() => {
    setAccessTokenProvider(async () => {
      if (!auth.isAuthenticated) return null;
      return auth.getAccessTokenSilently();
    });
  }, [auth]);

  const value = useMemo<SoulSeerAuth>(
    () => ({
      isAuthenticated: auth.isAuthenticated,
      isLoading: auth.isLoading,
      userName: auth.user?.name ?? auth.user?.email,
      login: () => auth.loginWithRedirect(),
      logout: () => auth.logout({ logoutParams: { returnTo: window.location.origin } })
    }),
    [auth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function SoulSeerAuthProvider({ children }: { children: React.ReactNode }) {
  const domain = import.meta.env.VITE_AUTH0_DOMAIN_URL?.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

  if (!domain || !clientId) {
    return <AuthContext.Provider value={{ isAuthenticated: false, isLoading: false, login: () => undefined, logout: () => undefined }}>{children}</AuthContext.Provider>;
  }

  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        audience,
        redirect_uri: import.meta.env.VITE_AUTH0_REDIRECT_URI ?? window.location.origin
      }}
      cacheLocation="localstorage"
      useRefreshTokens
    >
      <AuthBridge>{children}</AuthBridge>
    </Auth0Provider>
  );
}

export function useSoulSeerAuth() {
  return useContext(AuthContext);
}
