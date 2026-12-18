import { createContext, useContext, useState, useCallback, createElement, type ReactNode } from 'react';
import {
  getApiUrl,
  setServerUrl,
  setServerPassword,
  setServerHeaders,
  clearServer,
  getRecentServers,
  addRecentServer,
  type RecentServer,
} from '../api/serverConfig';

interface ServerContextType {
  apiUrl: string;
  isConnected: boolean;
  recentServers: RecentServer[];
  connect: (
    url: string,
    password?: string,
    headers?: Record<string, string>,
  ) => Promise<void>;
  disconnect: () => void;
}

const ServerContext = createContext<ServerContextType | null>(null);

function isElectron(): boolean {
  return typeof window !== 'undefined' && !!window.electronAPI?.isElectron;
}

export function ServerProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(() => {
    if (isElectron()) return true;
    try {
      return !!localStorage.getItem('midas:server:url');
    } catch {
      return false;
    }
  });
  const [recentServers, setRecentServers] = useState<RecentServer[]>(getRecentServers);
  const [apiUrl, setApiUrl] = useState(getApiUrl);

  const connect = useCallback(
    async (url: string, password?: string, headers?: Record<string, string>) => {
      const rawUrl = url.replace(/\/+$/, '');
      const apiBase = rawUrl.replace(/\/api$/, '');

      const requestHeaders = new Headers();
      for (const [name, value] of Object.entries(headers || {})) {
        try {
          requestHeaders.set(name, value);
        } catch {
          // Ignore malformed entries; the connect form validates before calling.
        }
      }
      if (password) {
        requestHeaders.set('x-sync-password', password);
      }

      let res: Response;
      try {
        res = await fetch(`${apiBase}/api/health`, {
          signal: AbortSignal.timeout(10000),
          redirect: 'error',
          headers: requestHeaders,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'TimeoutError') {
          throw new Error('Connection timed out. Check the URL and ensure the server is running.');
        }
        if (err instanceof TypeError) {
          throw new Error(
            'Cannot connect to server. Check the URL, server credentials, and that the server/proxy allows CORS requests (including OPTIONS preflight).',
          );
        }
        throw new Error('Failed to connect to server.');
      }

      if (res.status === 401) {
        throw new Error('Authentication failed. Check the server password and any auth header.');
      }

      if (!res.ok) {
        throw new Error('Server returned an error. Check the URL and ensure it is running.');
      }

      setServerUrl(rawUrl);
      if (password) {
        setServerPassword(password);
      } else {
        setServerPassword('');
      }
      setServerHeaders(headers || {});
      addRecentServer(rawUrl);

      setApiUrl(rawUrl);
      setRecentServers(getRecentServers());
      setConnected(true);
    },
    [],
  );

  const disconnect = useCallback(() => {
    clearServer();
    setConnected(false);
    setApiUrl(getApiUrl());
  }, []);

  return createElement(
    ServerContext.Provider,
    { value: { apiUrl, isConnected: connected, recentServers, connect, disconnect } },
    children,
  );
}

export function useServer() {
  const ctx = useContext(ServerContext);
  if (!ctx) throw new Error('useServer must be used within a ServerProvider');
  return ctx;
}
