import type { KeyboardEvent } from 'react';
import { isElectron } from '../api/transport';
import PasswordInput from './PasswordInput';

export type PasswordMode = 'binder' | 'server';

interface BinderPasswordFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  mode: PasswordMode;
  onModeChange: (mode: PasswordMode) => void;
  label?: string;
  isInvalid?: boolean;
  errorMessage?: string;
  autoFocus?: boolean;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * Shared prompt for a binder password with a "Forgot password?" fallback.
 *
 * In `binder` mode it asks for the binder's own password. Clicking
 * "Forgot password?" switches to `server` mode, where the server password
 * (the one set as SERVER_PASSWORD on the backend) authorizes the action
 * instead. The fallback is hidden in the Electron desktop app, which runs
 * core locally and has no server password.
 */
export default function BinderPasswordField({
  value,
  onValueChange,
  mode,
  onModeChange,
  label = 'Password',
  isInvalid,
  errorMessage,
  autoFocus,
  onKeyDown,
}: BinderPasswordFieldProps) {
  const allowServerFallback = !isElectron();

  function switchMode(next: PasswordMode) {
    onModeChange(next);
    onValueChange('');
  }

  return (
    <div className="flex flex-col gap-1.5">
      <PasswordInput
        label={mode === 'server' ? 'Server password' : label}
        value={value}
        onValueChange={onValueChange}
        isInvalid={isInvalid}
        errorMessage={errorMessage}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
      />
      {allowServerFallback && mode === 'binder' && (
        <button
          type="button"
          className="self-end text-xs text-primary hover:underline cursor-pointer"
          onClick={() => switchMode('server')}
        >
          Forgot password?
        </button>
      )}
      {allowServerFallback && mode === 'server' && (
        <>
          <p className="text-xs text-app-muted">Use the server password to continue.</p>
          <button
            type="button"
            className="self-end text-xs text-primary hover:underline cursor-pointer"
            onClick={() => switchMode('binder')}
          >
            Use binder password instead
          </button>
        </>
      )}
    </div>
  );
}
