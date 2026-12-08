import type { AuthUser } from '@/helpers/auth.helpers';
import { normalizeEmail } from '@/helpers/contact.helpers';
import type { AddressPayload } from '@/types/address.types';

import type { AddressFormState, ProfileFormState } from './profile.types';

export const splitUserName = (user: AuthUser | null): { firstName: string; lastName: string } => {
  const derivedName =
    typeof user?.name === 'string' && user.name.trim() ? user.name.trim().split(/\s+/) : [];

  const firstName =
    typeof user?.firstName === 'string' && user.firstName.trim()
      ? user.firstName.trim()
      : (derivedName[0] ?? '');

  const lastName =
    typeof user?.lastName === 'string' && user.lastName.trim()
      ? user.lastName.trim()
      : derivedName.slice(1).join(' ') || '';

  return { firstName, lastName };
};

export const buildFullPhoneNumber = (countryCode: string, phoneNumber: string): string => {
  const normalizedCountryCode = countryCode.trim();
  const normalizedPhoneNumber = phoneNumber.replace(/\D/g, '');
  const normalizedLocalPhoneNumber = normalizedCountryCode
    ? normalizedPhoneNumber.replace(/^0+/, '')
    : normalizedPhoneNumber;

  if (normalizedCountryCode && normalizedLocalPhoneNumber) {
    return `${normalizedCountryCode}${normalizedLocalPhoneNumber}`;
  }

  return normalizedCountryCode || normalizedLocalPhoneNumber;
};

export const splitFullPhoneNumber = (
  fullPhoneNumber: string,
  dialCode?: string
): Pick<AddressPayload, 'countryCode' | 'phoneNumber'> => {
  const normalizedPhone = fullPhoneNumber.trim();
  const normalizedCountryCode = dialCode ? `+${dialCode}` : '';
  const phoneDigits = normalizedPhone.replace(/\D/g, '');
  const countryCodeDigits = normalizedCountryCode.replace(/\D/g, '');
  const nationalPhoneNumber =
    countryCodeDigits && phoneDigits.startsWith(countryCodeDigits)
      ? phoneDigits.slice(countryCodeDigits.length)
      : phoneDigits;
  const normalizedNationalPhoneNumber = normalizedCountryCode
    ? nationalPhoneNumber.replace(/^0+/, '')
    : nationalPhoneNumber;

  return {
    countryCode: normalizedCountryCode,
    phoneNumber: normalizedNationalPhoneNumber,
  };
};

export const createInitialFormState = (user: AuthUser | null): ProfileFormState => {
  const { firstName, lastName } = splitUserName(user);

  return {
    firstName,
    lastName,
    countryCode:
      typeof user?.countryCode === 'string' && user.countryCode.trim()
        ? user.countryCode.trim()
        : '',
    phoneNumber: user?.phoneNumber != null ? String(user.phoneNumber).trim() : '',
    email: typeof user?.email === 'string' && user.email.trim() ? normalizeEmail(user.email) : '',
    newPassword: '',
    confirmPassword: '',
  };
};

export const createInitialAddressFormState = (): AddressFormState => {
  return {
    name: '',
    countryCode: '+91',
    phoneNumber: '',
    fullPhoneNumber: '+91',
    address: '',
    city: '',
    state: '',
    zip: '',
    country: 'India',
    addressType: '',
    addressLocation: '',
  };
};

export const createAddressPayload = (formState: AddressFormState) => {
  return {
    name: formState.name.trim(),
    countryCode: formState.countryCode.trim(),
    phoneNumber: formState.phoneNumber.trim(),
    address: formState.address.trim(),
    city: formState.city.trim(),
    state: formState.state.trim(),
    zip: formState.zip.trim(),
    country: formState.country.trim(),
    addressType: formState.addressType,
    addressLocation: formState.addressLocation,
  };
};

export const createAddressFormState = (
  address: AddressPayload & { id?: number; userId?: number }
): AddressFormState => {
  return {
    name: address.name,
    countryCode: address.countryCode,
    phoneNumber: address.phoneNumber,
    fullPhoneNumber: buildFullPhoneNumber(address.countryCode, address.phoneNumber),
    address: address.address,
    city: address.city,
    state: address.state,
    zip: address.zip,
    country: address.country,
    addressType: address.addressType,
    addressLocation: address.addressLocation,
  };
};

export const formatAddressEnumLabel = (value: string): string => {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};
