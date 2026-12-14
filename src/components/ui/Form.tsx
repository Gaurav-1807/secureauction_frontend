import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';

/**
 * Canonical form primitives — the single source of truth for how every field,
 * label, error and control looks across the app. Mirrors the Flomiz_full pattern:
 * a required field shows a red ` *` on its label (<FormLabel required>), and a
 * validation error renders inline under the field via <FieldError> (role="alert",
 * house error red = `text-danger`). Never hand-roll inputs/labels/errors — compose
 * <FormField> with <Input>/<Select>/<Textarea>/<DatePicker>/<NumberInput>.
 */

// Shared control chrome. `error` turns the border/ring red so an invalid field reads at a glance.
export function controlClass(error?: unknown, extra?: string) {
  return cn(
    'h-12 w-full border bg-background text-[15px] text-ink outline-none transition-colors',
    'placeholder:text-muted-2 disabled:bg-surface-alt disabled:text-muted-foreground',
    error
      ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
      : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/15',
    extra,
  );
}

/** Label with an optional required red asterisk. */
export function FormLabel({ children, required, htmlFor, className }: { children: ReactNode; required?: boolean; htmlFor?: string; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn('block text-[13px] font-medium text-ink', className)}>
      {children}
      {required && <span className="text-danger"> *</span>}
    </label>
  );
}

/** Canonical inline field-validation error. Renders nothing when `error` is falsy. */
export function FieldError({ error, className }: { error?: string | null | false; className?: string }) {
  if (!error) return null;
  return <p role="alert" className={cn('mt-1 text-[13px] text-danger', className)}>{error}</p>;
}

/** Form-level error banner (submit failed, server error). Renders nothing when empty. */
export function FormError({ error, className }: { error?: string | null | false; className?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className={cn('flex items-start gap-2 border-l-2 border-danger bg-danger-lighter px-3 py-2.5 text-sm text-danger', className)}>
      <Icon name="shield" size={16} className="mt-0.5 shrink-0" /> {error}
    </p>
  );
}

/** Success banner counterpart to <FormError>. */
export function FormSuccess({ message, className }: { message?: string | null | false; className?: string }) {
  if (!message) return null;
  return (
    <p className={cn('flex items-start gap-2 border-l-2 border-primary bg-primary-lighter px-3 py-2.5 text-sm text-primary-dark', className)}>
      <Icon name="check" size={16} className="mt-0.5 shrink-0" /> {message}
    </p>
  );
}

/** Field composition: label (+ required *) → control → hint / inline error. Use everywhere. */
export function FormField({
  label, required, error, hint, htmlFor, className, children,
}: {
  label?: string; required?: boolean; error?: string | null | false; hint?: string; htmlFor?: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <FormLabel required={required} htmlFor={htmlFor}>{label}</FormLabel>}
      {children}
      {error ? <FieldError error={error} /> : hint ? <span className="text-xs text-muted-2">{hint}</span> : null}
    </div>
  );
}

/** Text input with optional leading icon / trailing node and red error state. */
export function Input({
  className, icon, trailing, error, ...props
}: InputHTMLAttributes<HTMLInputElement> & { icon?: string; trailing?: ReactNode; error?: unknown }) {
  const input = <input aria-invalid={error ? true : undefined} className={controlClass(error, cn('px-3.5', icon && 'pl-11', trailing && 'pr-11', className))} {...props} />;
  if (!icon && !trailing) return input;
  return (
    <div className="group relative">
      {icon && <Icon name={icon} size={18} className={cn('pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors', error ? 'text-danger' : 'text-muted-2 group-focus-within:text-primary')} />}
      {input}
      {trailing && <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>}
    </div>
  );
}

/** Money / quantity input — tabular figures, optional prefix (e.g. ₹). */
export function NumberInput({
  className, error, prefix, suffix, ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: unknown; prefix?: ReactNode; suffix?: ReactNode }) {
  const input = <input type="number" inputMode="decimal" aria-invalid={error ? true : undefined} className={controlClass(error, cn('tnum px-3.5', prefix && 'pl-9', suffix && 'pr-9', className))} {...props} />;
  if (!prefix && !suffix) return input;
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">{prefix}</span>}
      {input}
      {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground">{suffix}</span>}
    </div>
  );
}

export function Textarea({ className, error, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: unknown }) {
  return <textarea aria-invalid={error ? true : undefined} className={controlClass(error, cn('h-auto min-h-24 px-3.5 py-2.5', className))} {...props} />;
}

export interface Option { value: string; label: string }

/** Native select with a custom chevron and red error state. Pass `options` or children. */
export function Select({
  className, error, options, children, placeholder, ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { error?: unknown; options?: Option[]; placeholder?: string }) {
  return (
    <div className="relative">
      <select aria-invalid={error ? true : undefined} className={controlClass(error, cn('appearance-none px-3.5 pr-10', className))} {...props}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options ? options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>) : children}
      </select>
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-2">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}

/** Native date / datetime field with a calendar icon and red error state. */
export function DatePicker({
  className, error, withTime, ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { error?: unknown; withTime?: boolean }) {
  return (
    <div className="relative">
      <Icon name="calendar" size={17} className={cn('pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2', error ? 'text-danger' : 'text-muted-2')} />
      <input type={withTime ? 'datetime-local' : 'date'} aria-invalid={error ? true : undefined} className={controlClass(error, cn('px-3.5 pl-11 [color-scheme:light]', className))} {...props} />
    </div>
  );
}

/**
 * Compact labelled control for filtering a list (status, category, …).
 * The single common component for every list/table filter.
 */
export function Filter({
  label, value, onChange, options, className,
}: { label?: string; value: string; onChange: (v: string) => void; options: Option[]; className?: string }) {
  return (
    <label className={cn('inline-flex h-10 items-center gap-2 border border-border bg-background pl-3 pr-2 text-sm', className)}>
      <Icon name="filter" size={15} className="text-muted-2" />
      {label && <span className="text-muted-foreground">{label}</span>}
      <div className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="appearance-none bg-transparent pr-6 font-medium text-ink outline-none">
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-muted-2">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>
    </label>
  );
}

/** Common file-picker control: a styled trigger over a hidden <input type="file">. */
export function FileUploadButton({
  onFile, accept, disabled, children, className,
}: { onFile: (file: File) => void; accept?: string; disabled?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark', disabled && 'pointer-events-none opacity-50', className)}>
      <Icon name="upload" size={15} /> {children}
      <input
        type="file" accept={accept} hidden disabled={disabled}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }}
      />
    </label>
  );
}

// Back-compat aliases (older imports used `Field` / `TextInput`).
export const Field = FormField;
export const TextInput = Input;
