import { z } from 'zod';

import { getCountryIso2, getCountryName } from '@/helpers/country.helpers';
import { getDisplayStateForCountry, normalizeStateForCountry } from '@/helpers/state.helpers';

export const addressTypeSchema = z.enum(['shipping', 'billing']);
export const addressLocationSchema = z.enum(['permanent', 'home', 'office']);

export const userAddressSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  countryCode: z.string().trim().min(1),
  phoneNumber: z.string().trim().min(1),
  address: z.string().trim().min(1),
  city: z.string().trim().min(1),
  state: z.string().trim().min(1),
  zip: z.string().trim().min(1),
  country: z.string().trim().min(1),
  addressType: addressTypeSchema,
  addressLocation: addressLocationSchema,
  userId: z.number().int().nonnegative(),
  // Not editable in the address form; carried so a saved billing address keeps them.
  email: z.string().optional(),
  company: z.string().optional(),
});

export const addressPayloadSchema = userAddressSchema.omit({
  id: true,
  userId: true,
  email: true,
  company: true,
});

export const backendAddressPayloadSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().max(100).optional(),
  countryCode: z.string().trim().max(10).optional(),
  phoneNumber: z.string().trim().max(50).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  company: z.string().trim().max(255).optional(),
  addressLine1: z.string().trim().min(1).max(255),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(1).max(255),
  state: z.string().trim().max(255).optional(),
  postcode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(10).optional(),
  type: addressTypeSchema,
  location: addressLocationSchema.optional(),
  isDefault: z.boolean().optional(),
});

// null empties a box the new country does not have.
export const backendAddressPatchPayloadSchema = backendAddressPayloadSchema.partial().extend({
  state: z.string().trim().max(255).nullable().optional(),
  postcode: z.string().trim().max(20).nullable().optional(),
});

export const backendUserAddressSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  type: addressTypeSchema,
  location: addressLocationSchema,
  firstName: z.string().nullable().optional(),
  lastName: z.string().nullable().optional(),
  countryCode: z.string().nullable().optional(),
  phoneNumber: z.string().nullable().optional(),
  email: z.string().trim().toLowerCase().nullable().optional(),
  company: z.string().nullable().optional(),
  addressLine1: z.string().nullable().optional(),
  addressLine2: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  postcode: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  isDefault: z.boolean().optional(),
});

const splitFullName = (name: string): { firstName: string; lastName?: string } => {
  const segments = name.trim().split(/\s+/).filter(Boolean);

  const firstName = segments[0] ?? '';
  const lastName = segments.slice(1).join(' ').trim() || undefined;

  return { firstName, lastName };
};

export const toBackendAddressPayload = (
  payload: AddressPayload
): z.infer<typeof backendAddressPayloadSchema> => {
  const { firstName, lastName } = splitFullName(payload.name);
  const countryCode = getCountryIso2(payload.country) ?? 'IN';

  return {
    firstName,
    ...(lastName ? { lastName } : {}),
    ...(payload.countryCode.trim() ? { countryCode: payload.countryCode.trim() } : {}),
    ...(payload.phoneNumber.trim() ? { phoneNumber: payload.phoneNumber.trim() } : {}),
    addressLine1: payload.address.trim(),
    city: payload.city.trim(),
    ...(payload.state.trim()
      ? { state: normalizeStateForCountry(payload.state, payload.country) }
      : {}),
    ...(payload.zip.trim() ? { postcode: payload.zip.trim() } : {}),
    country: countryCode,
    type: payload.addressType,
    location: payload.addressLocation,
  };
};

export const toBackendAddressPatchPayload = (
  payload: Partial<AddressPayload>
): z.infer<typeof backendAddressPatchPayloadSchema> => {
  const nextPayload: Partial<z.infer<typeof backendAddressPatchPayloadSchema>> = {};

  if (typeof payload.name === 'string') {
    const { firstName, lastName } = splitFullName(payload.name);
    if (firstName) {
      nextPayload.firstName = firstName;
    }
    nextPayload.lastName = lastName;
  }

  if (typeof payload.countryCode === 'string') {
    nextPayload.countryCode = payload.countryCode.trim() || undefined;
  }

  if (typeof payload.phoneNumber === 'string') {
    nextPayload.phoneNumber = payload.phoneNumber.trim() || undefined;
  }

  if (typeof payload.address === 'string') {
    nextPayload.addressLine1 = payload.address.trim() || undefined;
  }

  if (typeof payload.city === 'string') {
    nextPayload.city = payload.city.trim() || undefined;
  }

  if (typeof payload.state === 'string') {
    nextPayload.state = normalizeStateForCountry(payload.state, payload.country) ?? null;
  }

  if (typeof payload.zip === 'string') {
    nextPayload.postcode = payload.zip.trim() || null;
  }

  if (typeof payload.country === 'string') {
    const countryCode = getCountryIso2(payload.country);
    nextPayload.country = countryCode ?? undefined;
  }

  if (payload.addressType) {
    nextPayload.type = payload.addressType;
  }

  if (payload.addressLocation) {
    nextPayload.location = payload.addressLocation;
  }

  return nextPayload;
};

export const toUserAddress = (
  backendAddress: z.infer<typeof backendUserAddressSchema>
): UserAddress => {
  const fullName = `${backendAddress.firstName ?? ''} ${backendAddress.lastName ?? ''}`.trim();
  const line1 = backendAddress.addressLine1 ?? '';
  const line2 = backendAddress.addressLine2 ?? '';
  const mergedAddress = [line1, line2].filter(Boolean).join(', ');

  return {
    id: backendAddress.id,
    name: fullName || 'Address',
    countryCode: backendAddress.countryCode ?? '+91',
    phoneNumber: backendAddress.phoneNumber ?? '',
    address: mergedAddress,
    city: backendAddress.city ?? '',
    state: getDisplayStateForCountry(backendAddress.state, backendAddress.country) ?? '',
    zip: backendAddress.postcode ?? '',
    country: getCountryName(backendAddress.country) ?? 'India',
    addressType: backendAddress.type,
    addressLocation: backendAddress.location,
    userId: backendAddress.userId,
    email: backendAddress.email || undefined,
    company: backendAddress.company || undefined,
  };
};

export type AddressType = z.infer<typeof addressTypeSchema>;
export type AddressLocation = z.infer<typeof addressLocationSchema>;
export type UserAddress = z.infer<typeof userAddressSchema>;
export type AddressPayload = z.infer<typeof addressPayloadSchema>;
export type BackendAddressPayload = z.infer<typeof backendAddressPayloadSchema>;
export type BackendAddressPatchPayload = z.infer<typeof backendAddressPatchPayloadSchema>;
export type BackendUserAddress = z.infer<typeof backendUserAddressSchema>;
