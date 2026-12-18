const STORAGE_URL_KEY = 'midas:server:url';
const STORAGE_PASSWORD_KEY = 'midas:server:password';
const STORAGE_HEADERS_KEY = 'midas:server:headers';
const STORAGE_RECENT_KEY = 'midas:server:recent';

export interface RecentServer {
  url: string;
  lastConnected: string;
}

function isElectron(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI?.isElectron;
}

export function getApiUrl(): string {
  if (isElectron()) {
    return window.electronAPI!.getApiUrl;
  }
  const stored = getServerUrl();
  if (stored) return stored.replace(/\/api$/, '');
  const runtimeEnv = typeof window !== 'undefined' ? window.__ENV__ : undefined;
  return runtimeEnv?.VITE_API_URL || import.meta.env.VITE_API_URL || 'http://localhost:5001';
}

export function getServerUrl(): string | null {
  try {
    return localStorage.getItem(STORAGE_URL_KEY);
  } catch {
    return null;
  }
}

export function setServerUrl(url: string): void {
  localStorage.setItem(STORAGE_URL_KEY, url.replace(/\/+$/, ''));
}

export function getServerPassword(): string | null {
  try {
    return localStorage.getItem(STORAGE_PASSWORD_KEY);
  } catch {
    return null;
  }
}

export function setServerPassword(pw: string): void {
  localStorage.setItem(STORAGE_PASSWORD_KEY, pw);
}

export function getServerHeaders(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_HEADERS_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const headers: Record<string, string> = {};
    for (const [name, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof name === 'string' && typeof value === 'string') {
        headers[name] = value;
      }
    }
    return headers;
  } catch {
    return {};
  }
}

export function setServerHeaders(headers: Record<string, string>): void {
  if (Object.keys(headers).length === 0) {
    localStorage.removeItem(STORAGE_HEADERS_KEY);
  } else {
    localStorage.setItem(STORAGE_HEADERS_KEY, JSON.stringify(headers));
  }
}

/**
 * Builds request headers for the connected server: caller-provided headers
 * first, then stored custom headers, then the sync password (which wins on
 * conflict). Use for every request made to the server from the browser.
 */
export function getServerRequestHeaders(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  for (const [name, value] of Object.entries(getServerHeaders())) {
    try {
      headers.set(name, value);
    } catch {
      // Skip malformed entries so corrupted storage never breaks requests.
    }
  }
  const pw = getServerPassword();
  if (pw) headers.set('x-sync-password', pw);
  return headers;
}

export function clearServer(): void {
  localStorage.removeItem(STORAGE_URL_KEY);
  localStorage.removeItem(STORAGE_PASSWORD_KEY);
  localStorage.removeItem(STORAGE_HEADERS_KEY);
}

export function getRecentServers(): RecentServer[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addRecentServer(url: string): void {
  const normalized = url.replace(/\/+$/, '');
  const servers = getRecentServers().filter((s) => s.url !== normalized);
  servers.unshift({ url: normalized, lastConnected: new Date().toISOString() });
  localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(servers.slice(0, 5)));
}
