import { useState } from 'react';
import { Button, Input, type InputProps } from '@heroui/react';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';

type PasswordInputProps = Omit<InputProps, 'type' | 'endContent'>;

/**
 * Shared password input with a show/hide visibility toggle.
 * Drop-in replacement anywhere a password is entered.
 */
export default function PasswordInput(props: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Input
      {...props}
      type={showPassword ? 'text' : 'password'}
      endContent={
        <Button
          isIconOnly
          variant="light"
          size="sm"
          onPress={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          className="data-[hover=true]:bg-transparent min-w-0 h-auto p-0"
        >
          {showPassword ? <EyeSlashIcon width={18} /> : <EyeIcon width={18} />}
        </Button>
      }
    />
  );
}
