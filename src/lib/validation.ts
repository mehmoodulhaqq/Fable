export interface TextValidationOptions {
  label?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
}

export function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function validateText(
  value: string,
  {
    label = "This field",
    required = false,
    minLength,
    maxLength,
  }: TextValidationOptions = {},
): string | null {
  const text = normalizeText(value);

  if (!text) {
    return required ? `${label} is required.` : null;
  }

  if (minLength !== undefined && text.length < minLength) {
    return `${label} must be at least ${minLength} characters.`;
  }

  if (maxLength !== undefined && text.length > maxLength) {
    return `${label} must be ${maxLength} characters or fewer.`;
  }

  return null;
}

export function hasValidationError(
  value: string,
  options: TextValidationOptions = {},
): boolean {
  return validateText(value, options) !== null;
}
