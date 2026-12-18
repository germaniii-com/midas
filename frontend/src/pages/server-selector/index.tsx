import { useState } from 'react';
import { Button, Input, Card, CardBody, Select, SelectItem } from '@heroui/react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../hooks/useTheme';
import { useServer } from '../../hooks/useServer';
import ThemeSelectorButton from '../../components/ThemeSelectorButton';
import PasswordInput from '../../components/PasswordInput';
import {
  encodeBasicAuth,
  isValidHeaderName,
  hasLineBreaks,
  isForbiddenRequestHeader,
} from '../../utils/headers';
import { getErrorMessage } from '../../utils/toast';

type AuthPreset = 'none' | 'basic' | 'bearer';

interface HeaderRow {
  id: number;
  name: string;
  value: string;
}

let headerRowSeq = 0;

export default function ServerSelector() {
  const { theme, setTheme } = useTheme();
  const { connect, recentServers } = useServer();
  const [url, setUrl] = useState('');
  const [password, setPassword] = useState('');
  const [authPreset, setAuthPreset] = useState<AuthPreset>('none');
  const [basicUsername, setBasicUsername] = useState('');
  const [basicPassword, setBasicPassword] = useState('');
  const [bearerToken, setBearerToken] = useState('');
  const [headerRows, setHeaderRows] = useState<HeaderRow[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  /**
   * Builds the custom header map to send with every request to the server:
   * an Authorization header from the auth preset plus any additional rows.
   * Returns an error message instead of throwing so the form can display it.
   */
  function collectHeaders(): { headers: Record<string, string>; error: string } {
    const headers: Record<string, string> = {};

    if (authPreset === 'basic') {
      if (!basicUsername && !basicPassword) {
        return { headers, error: 'Enter a username and password for Basic auth' };
      }
      headers['Authorization'] = `Basic ${encodeBasicAuth(basicUsername, basicPassword)}`;
    } else if (authPreset === 'bearer') {
      if (!bearerToken.trim()) {
        return { headers, error: 'Enter a token for Bearer auth' };
      }
      headers['Authorization'] = `Bearer ${bearerToken.trim()}`;
    }

    const seen = new Set<string>();
    if (authPreset !== 'none') seen.add('authorization');

    for (const row of headerRows) {
      const name = row.name.trim();
      const value = row.value.trim();
      if (!name && !value) continue;
      if (!name) return { headers, error: 'Header name is required' };
      if (!value) return { headers, error: 'Header value is required' };
      if (!isValidHeaderName(name)) {
        return { headers, error: `"${name}" is not a valid header name` };
      }
      if (hasLineBreaks(value)) {
        return { headers, error: 'Header values cannot contain line breaks' };
      }
      if (isForbiddenRequestHeader(name)) {
        return { headers, error: `The browser cannot send the "${name}" header` };
      }
      const lower = name.toLowerCase();
      if (lower === 'x-sync-password') {
        return {
          headers,
          error: 'Use the Server Password field instead of an x-sync-password header',
        };
      }
      if (lower === 'authorization' && authPreset !== 'none') {
        return { headers, error: 'Authorization is already set by the auth preset' };
      }
      if (seen.has(lower)) {
        return { headers, error: `Duplicate header name: ${name}` };
      }
      seen.add(lower);
      headers[name] = value;
    }

    return { headers, error: '' };
  }

  async function handleConnect() {
    if (!url) {
      setError('Server URL is required');
      return;
    }
    const { headers, error: headerError } = collectHeaders();
    if (headerError) {
      setError(headerError);
      return;
    }
    setConnecting(true);
    setError('');
    try {
      await connect(url, password || undefined, headers);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to connect'));
    } finally {
      setConnecting(false);
    }
  }

  function handleRecentConnect(serverUrl: string) {
    setUrl(serverUrl);
    setError('');
  }

  function addHeaderRow() {
    setHeaderRows((rows) => [...rows, { id: ++headerRowSeq, name: '', value: '' }]);
  }

  function updateHeaderRow(id: number, field: 'name' | 'value', value: string) {
    setHeaderRows((rows) => rows.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    setError('');
  }

  function removeHeaderRow(id: number) {
    setHeaderRows((rows) => rows.filter((r) => r.id !== id));
  }

  function formatUrl(urlStr: string): string {
    try {
      const u = new URL(urlStr);
      return u.hostname + (u.port ? `:${u.port}` : '');
    } catch {
      return urlStr;
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Midas</h1>
        <ThemeSelectorButton theme={theme} onSelect={setTheme} />
      </div>

      <div className="flex flex-col gap-4 animate-fade-in-up">
        <p className="text-app-muted text-sm text-center">Connect to a Midas server</p>

        <Input
          label="Server URL"
          value={url}
          onValueChange={(v) => {
            setUrl(v);
            setError('');
          }}
          placeholder="http://192.168.1.100:5001"
          description="Host and port of the Midas server"
          isDisabled={connecting}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConnect();
          }}
        />

        <PasswordInput
          label="Server Password (optional)"
          value={password}
          onValueChange={(v) => {
            setPassword(v);
            setError('');
          }}
          description="Required only if the server has a sync password configured"
          isDisabled={connecting}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleConnect();
          }}
        />

        <p className="text-xs text-app-muted mt-2 font-medium uppercase tracking-wider">
          Request Headers (optional)
        </p>

        <Select
          label="Auth Header"
          description="Sent as the Authorization header on every request, e.g. for a proxy in front of the API"
          selectedKeys={[authPreset]}
          onSelectionChange={(keys) => {
            const val = Array.from(keys)[0];
            if (val) {
              setAuthPreset(String(val) as AuthPreset);
              setError('');
            }
          }}
          isDisabled={connecting}
        >
          <SelectItem key="none">None</SelectItem>
          <SelectItem key="basic">Basic Auth</SelectItem>
          <SelectItem key="bearer">Bearer Token</SelectItem>
        </Select>

        {authPreset === 'basic' && (
          <Input
            label="Username"
            value={basicUsername}
            onValueChange={(v) => {
              setBasicUsername(v);
              setError('');
            }}
            autoComplete="off"
            isDisabled={connecting}
          />
        )}

        {authPreset === 'basic' && (
          <PasswordInput
            label="Password"
            value={basicPassword}
            onValueChange={(v) => {
              setBasicPassword(v);
              setError('');
            }}
            isDisabled={connecting}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConnect();
            }}
          />
        )}

        {authPreset === 'bearer' && (
          <PasswordInput
            label="Token"
            value={bearerToken}
            onValueChange={(v) => {
              setBearerToken(v);
              setError('');
            }}
            isDisabled={connecting}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConnect();
            }}
          />
        )}

        {headerRows.length > 0 && (
          <div className="flex flex-col gap-2">
            {headerRows.map((row) => (
              <div key={row.id} className="flex items-center gap-2">
                <Input
                  aria-label="Header name"
                  placeholder="Header (e.g. X-API-Key)"
                  value={row.name}
                  onValueChange={(v) => updateHeaderRow(row.id, 'name', v)}
                  className="flex-1"
                  isDisabled={connecting}
                />
                <Input
                  aria-label="Header value"
                  placeholder="Value"
                  value={row.value}
                  onValueChange={(v) => updateHeaderRow(row.id, 'value', v)}
                  className="flex-1"
                  isDisabled={connecting}
                />
                <Button
                  isIconOnly
                  variant="light"
                  size="sm"
                  onPress={() => removeHeaderRow(row.id)}
                  aria-label="Remove header"
                  isDisabled={connecting}
                >
                  <TrashIcon width={18} />
                </Button>
              </div>
            ))}
          </div>
        )}

        <Button
          variant="flat"
          size="sm"
          onPress={addHeaderRow}
          startContent={<PlusIcon width={18} />}
          className="self-start"
          isDisabled={connecting}
        >
          Add Header
        </Button>

        {error && <p className="text-danger text-sm">{error}</p>}

        <Button
          color="primary"
          onPress={() => handleConnect()}
          isLoading={connecting}
          size="lg"
          className="w-full"
        >
          Connect
        </Button>

        {recentServers.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-app-muted mb-2 font-medium uppercase tracking-wider">
              Recent Servers
            </p>
            <div className="flex flex-col gap-2">
              {recentServers.map((s) => (
                <Card
                  key={s.url}
                  isPressable
                  onPress={() => handleRecentConnect(s.url)}
                  className="w-full transition-all"
                >
                  <CardBody className="p-3 flex flex-row items-center justify-between">
                    <span className="text-sm font-medium">{formatUrl(s.url)}</span>
                    <span className="text-xs text-app-muted">{s.url}</span>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
