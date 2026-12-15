const ADMIN_TOKEN_KEY = 'avero_admin_token';
const CUSTOMER_TOKEN_KEY = 'avero_customer_token';

const responseCache = new Map();
const inFlightRequests = new Map();

export function getAdminToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

export function getCustomerToken() {
  return localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
}

export function setCustomerToken(token) {
  if (token) {
    localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  }
}

export function peekApiCache(path) {
  return responseCache.get(path)?.data ?? null;
}

export function setApiCache(path, data) {
  responseCache.set(path, { data, ts: Date.now() });
}

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token, isFormData = false } = options;
  const headers = {
    Accept: 'application/json',
  };

  let authToken = token;
  if (authToken === undefined) {
    authToken = path.startsWith('/api/admin') ? getAdminToken() : getCustomerToken();
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let requestBody = body;
  if (body && !isFormData && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(path, {
    method,
    headers,
    body: requestBody,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : null;
    const error = new Error(firstError || data?.message || 'Request failed');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Deduplicate concurrent GETs and cache responses briefly in memory for instant navigation.
 */
export async function cachedApiRequest(path, { ttlMs = 30000, force = false } = {}) {
  if (!force) {
    const cached = responseCache.get(path);
    if (cached && Date.now() - cached.ts < ttlMs) {
      return cached.data;
    }
    const existingPromise = inFlightRequests.get(path);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const promise = apiRequest(path, { method: 'GET' })
    .then((data) => {
      responseCache.set(path, { data, ts: Date.now() });
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(path);
    });

  inFlightRequests.set(path, promise);
  return promise;
}

export function formatEGP(amount) {
  const num = Number(amount || 0);
  return `${num.toLocaleString('en-EG', { maximumFractionDigits: 0 })} EGP`;
}

export const EGYPT_GOVERNORATES = [
  'Cairo',
  'Giza',
  'Alexandria',
  'Qalyubia',
  'Dakahlia',
  'Sharqia',
  'Gharbia',
  'Monufia',
  'Beheira',
  'Ismailia',
  'Suez',
  'Port Said',
  'Fayoum',
  'Beni Suef',
  'Minya',
  'Assiut',
  'Sohag',
  'Qena',
  'Luxor',
  'Aswan',
  'Red Sea',
  'Matrouh',
  'Damietta',
  'Kafr El Sheikh',
  'New Valley',
  'North Sinai',
  'South Sinai',
];
