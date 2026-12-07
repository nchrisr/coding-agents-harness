import { type ComponentProps } from 'react';

import { cn } from '../../lib/utils.js';

export interface RadioCardProps extends Omit<ComponentProps<'button'>, 'onSelect'> {
  checked: boolean;
  onSelect: () => void;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** One choice in a group of cards, picked like a radio button. */
export function RadioCard({ checked, onSelect, className, children, ...props }: RadioCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      data-state={checked ? 'checked' : 'unchecked'}
      className={cn(
        'flex w-full items-start justify-between gap-3 rounded-md border border-border p-3 text-left text-sm',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        checked && 'border-primary bg-secondary',
        className,
      )}
      onClick={onSelect}
      {...props}
    >
      <span className="flex flex-col gap-0.5">{children}</span>
      {checked && <CheckIcon />}
    </button>
  );
}
