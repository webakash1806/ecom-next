// Apart from contact.helpers because the phone number library is large and only pages where a
// phone number is typed need it.
import { isValidPhoneNumber, parsePhoneNumberWithError } from 'libphonenumber-js';

import { getPhoneDigits } from './contact.helpers';

export const parsePhone = (fullPhone: string) => {
  try {
    const phoneNumber = parsePhoneNumberWithError(fullPhone);
    return {
      countryCode: `+${phoneNumber.countryCallingCode}`,
      phoneNumber: String(phoneNumber.nationalNumber),
    };
  } catch {
    throw new Error('Invalid phone number. Include country code, for example +91XXXXXXXXXX');
  }
};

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
