/**
 * Tiny shared client-side validation helper so every form reports required/invalid
 * fields inline the same way (paired with <FormField error> + <FormLabel required>).
 * The server remains the source of truth; this just gives immediate inline feedback.
 */
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export interface FieldSpec<T> {
  key: keyof T;
  label: string;
  required?: boolean;
  /** Optional extra check; return a message to flag the field invalid. */
  validate?: (value: T[keyof T], values: T) => string | undefined;
}

/** Build an errors map from a list of field specs. Empty map ⇒ valid. */
export function validateFields<T>(values: T, specs: FieldSpec<T>[]): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const s of specs) {
    const v = values[s.key];
    const empty = v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
    if (s.required && empty) {
      errors[s.key] = `${s.label} is required`;
      continue;
    }
    if (!empty && s.validate) {
      const msg = s.validate(v, values);
      if (msg) errors[s.key] = msg;
    }
  }
  return errors;
}

export const isEmail = (v: unknown): boolean => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
