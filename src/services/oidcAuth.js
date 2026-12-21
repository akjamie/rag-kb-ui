/**
 * Minimal, zero-dependency OIDC Authorization Code + PKCE (S256) client.
 * Tokens are stored in sessionStorage (cleared when the tab closes).
 */

const VERIFIER_KEY = 'oidc_pkce_verifier';
const STATE_KEY = 'oidc_oauth_state';
const TOKEN_KEY = 'oidc_access_token';
const REFRESH_TOKEN_KEY = 'oidc_refresh_token';
const ID_TOKEN_KEY = 'oidc_id_token';
const EXPIRES_AT_KEY = 'oidc_expires_at';
const TOKEN_ENDPOINT_KEY = 'oidc_token_endpoint';
const CLIENT_ID_KEY = 'oidc_client_id';

let refreshInFlight = null;

function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomUrlSafe(length = 48) {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return base64UrlEncode(arr);
}

async function sha256Base64Url(input) {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export function getStoredAccessToken() {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem('token') || '';
}

export function clearAuthTokens() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(ID_TOKEN_KEY);
  sessionStorage.removeItem(EXPIRES_AT_KEY);
  sessionStorage.removeItem(TOKEN_ENDPOINT_KEY);
  sessionStorage.removeItem(CLIENT_ID_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function clearOidcSession() {
  sessionStorage.removeItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  clearAuthTokens();
}

function isTokenExpiringSoon(skewMs = 60_000) {
  const raw = sessionStorage.getItem(EXPIRES_AT_KEY);
  if (!raw) return false;
  const expiresAt = Number(raw);
  if (!Number.isFinite(expiresAt)) return false;
  return Date.now() + skewMs >= expiresAt;
}

function persistTokens(tokens, tokenEndpoint, clientId) {
  if (tokens.access_token) {
    sessionStorage.setItem(TOKEN_KEY, tokens.access_token);
  }
  if (tokens.refresh_token) {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  }
  if (tokens.id_token) {
    sessionStorage.setItem(ID_TOKEN_KEY, tokens.id_token);
  }
  if (typeof tokens.expires_in === 'number' && tokens.expires_in > 0) {
    sessionStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + tokens.expires_in * 1000));
  }
  if (tokenEndpoint) {
    sessionStorage.setItem(TOKEN_ENDPOINT_KEY, tokenEndpoint);
  }
  if (clientId) {
    sessionStorage.setItem(CLIENT_ID_KEY, clientId);
  }
}

export async function refreshOidcToken() {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  const tokenEndpoint = sessionStorage.getItem(TOKEN_ENDPOINT_KEY);
  const clientId = sessionStorage.getItem(CLIENT_ID_KEY);
  if (!refreshToken || !tokenEndpoint || !clientId) {
    return '';
  }

  refreshInFlight = (async () => {
    try {
      const body = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: clientId,
        refresh_token: refreshToken,
      });
      const resp = await fetch(tokenEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (!resp.ok) {
        clearOidcSession();
        return '';
      }
      const tokens = await resp.json();
      if (!tokens.access_token) {
        clearOidcSession();
        return '';
      }
      persistTokens(tokens, tokenEndpoint, clientId);
      return tokens.access_token;
    } catch {
      return '';
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function ensureFreshAccessToken() {
  const token = getStoredAccessToken();
  if (!token) return '';
  if (!sessionStorage.getItem(REFRESH_TOKEN_KEY)) return token;
  if (isTokenExpiringSoon()) {
    const refreshed = await refreshOidcToken();
    return refreshed || '';
  }
  return token;
}

export async function startOidcLogin(authCfg, redirectPath = '/') {
  if (!authCfg?.authorization_endpoint || !authCfg?.client_id) {
    throw new Error('OIDC is enabled, but authorization_endpoint or client_id is missing.');
  }
  const verifier = randomUrlSafe(48);
  const challenge = await sha256Base64Url(verifier);
  const state = randomUrlSafe(24);
  const redirectUri = `${window.location.origin}${redirectPath}`;

  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: authCfg.client_id,
    redirect_uri: redirectUri,
    scope: authCfg.scopes || 'openid profile email',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  window.location.href = `${authCfg.authorization_endpoint}?${params.toString()}`;
}

export async function completeOidcCallback(authCfg, apiBaseUrl, redirectPath = '/') {
  const search = new URLSearchParams(window.location.search);
  const code = search.get('code');
  const returnedState = search.get('state');
  const oauthError = search.get('error');

  if (oauthError) {
    throw new Error(search.get('error_description') || `OIDC login failed: ${oauthError}`);
  }
  if (!code) {
    return null;
  }

  const expectedState = sessionStorage.getItem(STATE_KEY);
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);

  if (!expectedState || returnedState !== expectedState) {
    window.history.replaceState({}, document.title, window.location.pathname);
    throw new Error('OIDC state validation failed (possible CSRF). Please retry sign-in.');
  }
  if (!verifier || !authCfg?.token_endpoint || !authCfg?.client_id) {
    throw new Error('OIDC PKCE exchange cannot proceed: missing verifier or token_endpoint.');
  }

  const redirectUri = `${window.location.origin}${redirectPath}`;
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: authCfg.client_id,
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
  });

  const tokenResp = await fetch(authCfg.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!tokenResp.ok) {
    const errText = await tokenResp.text().catch(() => '');
    throw new Error(`Token exchange failed (${tokenResp.status}): ${errText.slice(0, 160)}`);
  }

  const tokens = await tokenResp.json();
  const accessToken = tokens.access_token || '';
  if (!accessToken) {
    throw new Error('OIDC token response did not include an access_token.');
  }

  persistTokens(tokens, authCfg.token_endpoint, authCfg.client_id);

  const meUrl = `${(apiBaseUrl || '').replace(/\/$/, '')}/auth/me`;
  const meResp = await fetch(meUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!meResp.ok) {
    clearOidcSession();
    window.history.replaceState({}, document.title, window.location.pathname);
    throw new Error(`Failed to load verified user profile (${meResp.status}).`);
  }
  const me = await meResp.json();
  const userObj = {
    id: me.user_id,
    name: me.name || me.email || me.user_id,
    email: me.email || '',
    role: me.role || 'member',
    auth_mode: 'oidc',
  };
  localStorage.setItem('user', JSON.stringify(userObj));
  window.history.replaceState({}, document.title, window.location.pathname);
  return userObj;
}
