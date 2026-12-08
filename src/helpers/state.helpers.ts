import { getCountryIso2 } from '@/helpers/country.helpers';

const INDIAN_STATE_NAME_BY_CODE = Object.freeze({
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CT: 'Chhattisgarh',
  DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TS: 'Telangana',
  TR: 'Tripura',
  UK: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
} as const);

const INDIAN_STATE_ALIASES = Object.freeze({
  'andaman nicobar islands': 'AN',
  'andaman and nicobar islands': 'AN',
  'andhra pradesh': 'AP',
  'arunachal pradesh': 'AR',
  assam: 'AS',
  bihar: 'BR',
  chandigarh: 'CH',
  chhattisgarh: 'CT',
  'dadra and nagar haveli': 'DD',
  'daman and diu': 'DD',
  'dadra and nagar haveli and daman and diu': 'DD',
  delhi: 'DL',
  'nct of delhi': 'DL',
  goa: 'GA',
  gujarat: 'GJ',
  'himachal pradesh': 'HP',
  haryana: 'HR',
  jharkhand: 'JH',
  'jammu and kashmir': 'JK',
  karnataka: 'KA',
  kerala: 'KL',
  ladakh: 'LA',
  maharashtra: 'MH',
  meghalaya: 'ML',
  manipur: 'MN',
  'madhya pradesh': 'MP',
  mizoram: 'MZ',
  nagaland: 'NL',
  odisha: 'OD',
  orissa: 'OD',
  punjab: 'PB',
  puducherry: 'PY',
  pondicherry: 'PY',
  rajasthan: 'RJ',
  sikkim: 'SK',
  'tamil nadu': 'TN',
  telangana: 'TS',
  tripura: 'TR',
  uttarakhand: 'UK',
  uttaranchal: 'UK',
  'uttar pradesh': 'UP',
  'west bengal': 'WB',
} as const);

const normalizeStateKey = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const isIndia = (country?: string | null): boolean => getCountryIso2(country) === 'IN';

export const getIndianStateCode = (value?: string | null): string | undefined => {
  const trimmedValue = value?.trim();

  if (!trimmedValue) {
    return undefined;
  }

  const upperValue = trimmedValue.toUpperCase();
  if (upperValue in INDIAN_STATE_NAME_BY_CODE) {
    return upperValue;
  }

  return INDIAN_STATE_ALIASES[normalizeStateKey(trimmedValue) as keyof typeof INDIAN_STATE_ALIASES];
};

export const getIndianStateName = (value?: string | null): string | undefined => {
  const stateCode = getIndianStateCode(value);

  if (!stateCode) {
    return undefined;
  }

  return INDIAN_STATE_NAME_BY_CODE[stateCode as keyof typeof INDIAN_STATE_NAME_BY_CODE];
};

export const normalizeStateForCountry = (
  state?: string | null,
  country?: string | null
): string | undefined => {
  const trimmedState = state?.trim();

  if (!trimmedState) {
    return undefined;
  }

  if (!isIndia(country)) {
    return trimmedState;
  }

  return getIndianStateCode(trimmedState) ?? trimmedState;
};

export const getDisplayStateForCountry = (
  state?: string | null,
  country?: string | null
): string | undefined => {
  const trimmedState = state?.trim();

  if (!trimmedState) {
    return undefined;
  }

  if (!isIndia(country)) {
    return trimmedState;
  }

  return getIndianStateName(trimmedState) ?? trimmedState;
};

export { INDIAN_STATE_NAME_BY_CODE };
