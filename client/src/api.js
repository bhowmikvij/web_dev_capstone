const EXPLICIT_BASE = import.meta.env?.VITE_API_URL || '';
const IS_PROD = Boolean(import.meta.env?.PROD);

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = token => { accessToken = token; };

export function buildApiUrl(path, { prod = IS_PROD, explicitBase = EXPLICIT_BASE } = {}) {
  if (explicitBase) return `${explicitBase}${path}`;
  if (!prod) return `http://localhost:5000/api${path}`;

  const [pathname, query = ''] = path.split('?');
  const cleanPath = pathname.replace(/^\/+/, '');
  const params = new URLSearchParams(query);
  params.set('__path', cleanPath);
  return `/api/index?${params.toString()}`;
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(buildApiUrl('/auth/refresh'), { method: 'POST', credentials: 'include' })
      .then(async refreshed => {
        if (!refreshed.ok) {
          setAccessToken(null);
          return null;
        }
        const data = await refreshed.json().catch(() => null);
        const token = data?.accessToken || null;
        setAccessToken(token);
        return token;
      })
      .catch(() => {
        setAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function api(path, options = {}, retry = true) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let response = await fetch(buildApiUrl(path), { ...options, headers, credentials: 'include' });
  if (response.status === 401 && retry && !path.startsWith('/auth/')) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.Authorization = `Bearer ${newToken}`;
      response = await fetch(buildApiUrl(path), { ...options, headers, credentials: 'include' });
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const jsonBody = value => JSON.stringify(value);
