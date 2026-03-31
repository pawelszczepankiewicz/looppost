export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidUrl(url: string): boolean {
  if (!url) return true; // Optional
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function minLength(value: string, min: number): string | null {
  if (value.length < min) return `Must be at least ${min} characters`;
  return null;
}

export function required(value: unknown): string | null {
  if (!value || (typeof value === 'string' && !value.trim())) return 'This field is required';
  return null;
}
