import { Input } from '@heroui/react';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface SearchInputProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Free-text search input with a magnifier icon and a clear button.
 * Callers are responsible for debouncing `value` before querying.
 */
export function SearchInput({
  value,
  onValueChange,
  placeholder = 'Search',
  ariaLabel,
  className,
}: SearchInputProps) {
  return (
    <Input
      type="text"
      value={value}
      onValueChange={onValueChange}
      placeholder={placeholder}
      aria-label={ariaLabel ?? placeholder}
      size="sm"
      variant="bordered"
      startContent={<MagnifyingGlassIcon width={16} className="text-default-400" />}
      endContent={
        value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onValueChange('')}
            className="flex items-center justify-center text-default-400 transition-colors duration-150 hover:text-default-600"
          >
            <XMarkIcon width={16} />
          </button>
        ) : null
      }
      className={className}
    />
  );
}
