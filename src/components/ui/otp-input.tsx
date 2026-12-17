import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { cn } from '@/lib/utils';

export interface OtpInputProps {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  onComplete?: (val: string) => void;
  className?: string;
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
  onComplete,
  className,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastCompletedRef = useRef<string>('');

  const cleanValue = value.replace(/\D/g, '').slice(0, length);
  const digits = Array.from({ length }, (_, idx) => cleanValue[idx] ?? '');

  useEffect(() => {
    if (cleanValue.length < length) {
      lastCompletedRef.current = '';
    }
  }, [cleanValue, length]);

  useEffect(() => {
    if (!autoFocus || disabled) return;
    const targetIdx = Math.min(cleanValue.length, length - 1);
    inputRefs.current[targetIdx]?.focus();
    // Only focus on initial mount or when autoFocus toggles on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFocus, disabled]);

  const focusSlot = (idx: number) => {
    const clamped = Math.max(0, Math.min(idx, length - 1));
    inputRefs.current[clamped]?.focus();
  };

  const commit = (nextDigits: string[], nextFocusIdx?: number) => {
    const nextValue = nextDigits.join('').replace(/\D/g, '').slice(0, length);
    onChange(nextValue);

    if (nextFocusIdx !== undefined) {
      focusSlot(nextFocusIdx);
    }

    if (
      nextValue.length === length &&
      nextValue !== lastCompletedRef.current
    ) {
      lastCompletedRef.current = nextValue;
      onComplete?.(nextValue);
    }
  };

  const handleChange = (idx: number, rawInput: string) => {
    const onlyDigits = rawInput.replace(/\D/g, '');

    if (!onlyDigits) {
      const next = [...digits];
      next[idx] = '';
      commit(next);
      return;
    }

    // Overwriting an existing single digit when caret was placed after it
    if (onlyDigits.length === 2 && digits[idx] && onlyDigits[0] === digits[idx]) {
      const next = [...digits];
      next[idx] = onlyDigits[1];
      commit(next, Math.min(idx + 1, length - 1));
      return;
    }

    // Multi-character input (e.g. mobile SMS / authenticator autofill)
    if (onlyDigits.length > 1) {
      if (onlyDigits.length >= length) {
        const sliced = onlyDigits.slice(0, length).split('');
        commit(sliced, length - 1);
        return;
      }
      const next = [...digits];
      for (let i = 0; i < onlyDigits.length && idx + i < length; i++) {
        next[idx + i] = onlyDigits[i];
      }
      commit(next, Math.min(idx + onlyDigits.length, length - 1));
      return;
    }

    const next = [...digits];
    next[idx] = onlyDigits;
    commit(next, Math.min(idx + 1, length - 1));
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[idx]) {
        next[idx] = '';
        commit(next, idx);
      } else if (idx > 0) {
        next[idx - 1] = '';
        commit(next, idx - 1);
      }
      return;
    }

    if (e.key === 'Delete') {
      e.preventDefault();
      const next = [...digits];
      next[idx] = '';
      commit(next, idx);
      return;
    }

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusSlot(idx - 1);
      return;
    }

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusSlot(idx + 1);
      return;
    }

    if (e.key === 'Home') {
      e.preventDefault();
      focusSlot(0);
      return;
    }

    if (e.key === 'End') {
      e.preventDefault();
      focusSlot(length - 1);
    }
  };

  const handlePaste = (idx: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, length);
    if (!pasted) return;

    if (pasted.length >= length || idx === 0) {
      const next = Array.from({ length }, (_, i) => pasted[i] ?? '');
      commit(next, Math.min(pasted.length, length - 1));
      return;
    }

    const next = [...digits];
    for (let i = 0; i < pasted.length && idx + i < length; i++) {
      next[idx + i] = pasted[i];
    }
    commit(next, Math.min(idx + pasted.length, length - 1));
  };

  return (
    <div
      role="group"
      aria-label="一次性验证码输入"
      className={cn('flex items-center justify-center gap-2', className)}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          aria-label={`第 ${idx + 1} 位验证码`}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={(e) => handlePaste(idx, e)}
          onFocus={(e) => e.currentTarget.select()}
          className={cn(
            'h-12 w-11 rounded-lg border border-input bg-background text-center font-mono text-lg font-semibold tabular-nums text-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-150 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30',
            digit && 'border-foreground/25 dark:border-white/25'
          )}
        />
      ))}
    </div>
  );
}
