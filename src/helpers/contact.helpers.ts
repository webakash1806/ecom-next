import { isValidPhoneNumber } from 'libphonenumber-js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmailInput = (value: string): string => value.toLowerCase();

export const normalizeEmail = (value: string | null | undefined): string =>
  (value ?? '').trim().toLowerCase();

export const getPhoneDigits = (value: string | null | undefined): string =>
  (value ?? '').replace(/\D/g, '');

export const isValidFullPhoneNumber = (value: string | null | undefined): boolean => {
  const normalized = (value ?? '').trim();
  const digits = getPhoneDigits(normalized);

  if (!normalized || !normalized.startsWith('+') || digits.length < 8 || digits.length > 15) {
    return false;
  }

  return isValidPhoneNumber(normalized);
};

export const getFullPhoneNumberError = (
  value: string | null | undefined,
  label = 'Phone number'
): string | null => {
  const normalized = (value ?? '').trim();

  if (!normalized) {
    return `${label} is required.`;
  }

  if (!normalized.startsWith('+')) {
    return `${label} must include country code.`;
  }

  if (!isValidFullPhoneNumber(normalized)) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }

  return null;
};
