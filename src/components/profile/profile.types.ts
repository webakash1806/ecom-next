import type { ParsedCountry } from 'react-international-phone';

import type { LucideIcon } from 'lucide-react';

import type {
  AddressLocation,
  AddressPayload,
  AddressType,
  UserAddress,
} from '@/types/address.types';

export type Tab =
  | 'profile'
  | 'orders'
  | 'questions'
  | 'wishlist'
  | 'addresses'
  | 'support'
  | 'coupons'
  | 'track';

export type ProfileFormState = {
  firstName: string;
  lastName: string;
  countryCode: string;
  phoneNumber: string;
  email: string;
  newPassword: string;
  confirmPassword: string;
};

export type FieldErrors = Partial<Record<keyof ProfileFormState, string>>;

export type AddressFormState = Omit<AddressPayload, 'addressType' | 'addressLocation'> & {
  addressType: AddressType | '';
  addressLocation: AddressLocation | '';
  fullPhoneNumber: string;
};

export type AddressFieldErrors = Partial<Record<keyof AddressFormState, string>>;

export type AddressNotice = {
  tone: 'success' | 'error' | 'info';
  message: string;
};

export type MenuItem = {
  id: Tab;
  label: string;
  icon: LucideIcon;
};

export type PhoneFieldMeta = {
  country: ParsedCountry;
  inputValue: string;
};

export type SimplePanelRow = {
  title: string;
  detail: string;
  status?: string;
};

export type { UserAddress };
