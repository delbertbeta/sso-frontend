import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const fieldBaseClass =
  'w-full rounded-lg border border-input bg-transparent dark:bg-input/30 text-sm text-foreground shadow-xs placeholder:text-muted-foreground/75 transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground disabled:opacity-60';

const fieldErrorClass =
  'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20';

export interface InputProps extends ComponentProps<'input'> {
  error?: boolean;
}

export function Input({ className, error, ...props }: InputProps) {
  return (
    <input
      aria-invalid={error || undefined}
      className={cn(
        fieldBaseClass,
        'h-9 px-3',
        error && fieldErrorClass,
        className
      )}
      {...props}
    />
  );
}

export interface PasswordInputProps extends Omit<InputProps, 'type'> {}

export function PasswordInput({
  className,
  error,
  disabled,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        error={error}
        disabled={disabled}
        className={cn('pr-9', className)}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? '隐藏密码' : '显示密码'}
        className="pressable absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Eye className="h-4 w-4" strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  error?: boolean;
}

export function Textarea({ className, error, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={error || undefined}
      className={cn(
        fieldBaseClass,
        'min-h-[84px] resize-y px-3 py-2 leading-relaxed',
        error && fieldErrorClass,
        className
      )}
      {...props}
    />
  );
}

export interface LabelProps extends ComponentProps<'label'> {
  required?: boolean;
}

export function Label({
  className,
  required,
  children,
  ...props
}: LabelProps) {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-1 text-sm font-medium leading-none text-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span className="text-destructive" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldError({
  message,
  className,
}: {
  message?: string;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className={cn('mt-1.5 text-xs leading-snug text-destructive', className)}
    >
      {message}
    </p>
  );
}
