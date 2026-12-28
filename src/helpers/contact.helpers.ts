export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const normalizeEmailInput = (value: string): string => value.toLowerCase();

export const normalizeEmail = (value: string | null | undefined): string =>
  (value ?? '').trim().toLowerCase();

export const getPhoneDigits = (value: string | null | undefined): string =>
  (value ?? '').replace(/\D/g, '');
