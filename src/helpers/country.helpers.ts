import { defaultCountries, parseCountry } from 'react-international-phone';

type CountryRecord = {
  dialCode: string;
  iso2: string;
  name: string;
};

export type CountryCurrencyOption = {
  countryCode: string;
  countryName: string;
  currencyCode: string;
  currencySymbol: string;
  label: string;
};

const countryRecordByIso2 = defaultCountries.reduce<Record<string, CountryRecord>>(
  (accumulator, countryData) => {
    const parsedCountry = parseCountry(countryData);
    const iso2 = parsedCountry.iso2?.toUpperCase();
    const name = parsedCountry.name?.trim();

    if (!iso2 || !name || accumulator[iso2]) {
      return accumulator;
    }

    accumulator[iso2] = {
      dialCode: `+${parsedCountry.dialCode}`,
      iso2,
      name,
    };

    return accumulator;
  },
  {}
);

export const COUNTRY_RECORDS = Object.freeze(
  Object.values(countryRecordByIso2).sort((left, right) => left.name.localeCompare(right.name))
);

/** Two countries are called "Congo", and the shop tells countries apart by name. */
export const COUNTRY_NAMES: readonly string[] = [
  ...new Set(COUNTRY_RECORDS.map((country) => country.name)),
];

export const COUNTRY_DIAL_CODE_BY_NAME: Readonly<Record<string, string>> = Object.freeze(
  COUNTRY_RECORDS.reduce<Record<string, string>>((accumulator, country) => {
    accumulator[country.name] = country.dialCode;
    return accumulator;
  }, {})
);

export const COUNTRY_ISO2_BY_NAME: Readonly<Record<string, string>> = Object.freeze(
  COUNTRY_RECORDS.reduce<Record<string, string>>((accumulator, country) => {
    accumulator[country.name] = country.iso2;
    return accumulator;
  }, {})
);

/** Short names people type that are not the country's 2-letter code. */
const COUNTRY_SHORT_NAMES: Readonly<Record<string, string>> = { usa: 'US', uk: 'GB', uae: 'AE' };

const foldText = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Country names with the text in them, best match first: "oman" gives Oman before Romania. */
export const searchCountries = (search: string): readonly string[] => {
  const text = foldText(search);
  if (!text) return COUNTRY_NAMES;
  const code = COUNTRY_SHORT_NAMES[text] ?? text.toUpperCase();
  const rank = ({ iso2, name }: CountryRecord) => {
    const folded = foldText(name);
    if (iso2 === code) return 0;
    if (folded.startsWith(text)) return 1;
    return folded.includes(text) ? 2 : 3;
  };
  const found = COUNTRY_RECORDS.map((country) => ({ name: country.name, rank: rank(country) }))
    .filter((country) => country.rank < 3)
    .sort((left, right) => left.rank - right.rank);
  return [...new Set(found.map((country) => country.name))];
};

export const COUNTRY_NAME_BY_ISO2: Readonly<Record<string, string>> = Object.freeze(
  COUNTRY_RECORDS.reduce<Record<string, string>>((accumulator, country) => {
    accumulator[country.iso2] = country.name;
    return accumulator;
  }, {})
);

const COUNTRY_CURRENCY_CODE_BY_ISO2: Readonly<Record<string, string>> = Object.freeze({
  AD: 'EUR',
  AE: 'AED',
  AF: 'AFN',
  AG: 'XCD',
  AL: 'ALL',
  AM: 'AMD',
  AO: 'AOA',
  AR: 'ARS',
  AT: 'EUR',
  AU: 'AUD',
  AW: 'AWG',
  AZ: 'AZN',
  BA: 'BAM',
  BB: 'BBD',
  BD: 'BDT',
  BE: 'EUR',
  BF: 'XOF',
  BG: 'EUR',
  BH: 'BHD',
  BI: 'BIF',
  BJ: 'XOF',
  BN: 'BND',
  BO: 'BOB',
  BQ: 'USD',
  BR: 'BRL',
  BS: 'BSD',
  BT: 'BTN',
  BW: 'BWP',
  BY: 'BYN',
  BZ: 'BZD',
  CA: 'CAD',
  CD: 'CDF',
  CF: 'XAF',
  CG: 'XAF',
  CH: 'CHF',
  CI: 'XOF',
  CL: 'CLP',
  CM: 'XAF',
  CN: 'CNY',
  CO: 'COP',
  CR: 'CRC',
  CU: 'CUP',
  CV: 'CVE',
  CW: 'XCG',
  CY: 'EUR',
  CZ: 'CZK',
  DE: 'EUR',
  DJ: 'DJF',
  DK: 'DKK',
  DM: 'XCD',
  DO: 'DOP',
  DZ: 'DZD',
  EC: 'USD',
  EE: 'EUR',
  EG: 'EGP',
  ER: 'ERN',
  ES: 'EUR',
  ET: 'ETB',
  FI: 'EUR',
  FJ: 'FJD',
  FM: 'USD',
  FO: 'DKK',
  FR: 'EUR',
  GA: 'XAF',
  GB: 'GBP',
  GD: 'XCD',
  GE: 'GEL',
  GF: 'EUR',
  GH: 'GHS',
  GI: 'GIP',
  GL: 'DKK',
  GM: 'GMD',
  GN: 'GNF',
  GP: 'EUR',
  GQ: 'XAF',
  GR: 'EUR',
  GT: 'GTQ',
  GU: 'USD',
  GW: 'XOF',
  GY: 'GYD',
  HK: 'HKD',
  HN: 'HNL',
  HR: 'EUR',
  HT: 'HTG',
  HU: 'HUF',
  ID: 'IDR',
  IE: 'EUR',
  IL: 'ILS',
  IN: 'INR',
  IO: 'USD',
  IQ: 'IQD',
  IR: 'IRR',
  IS: 'ISK',
  IT: 'EUR',
  JM: 'JMD',
  JO: 'JOD',
  JP: 'JPY',
  KE: 'KES',
  KG: 'KGS',
  KH: 'KHR',
  KI: 'AUD',
  KM: 'KMF',
  KN: 'XCD',
  KP: 'KPW',
  KR: 'KRW',
  KW: 'KWD',
  KY: 'KYD',
  KZ: 'KZT',
  LA: 'LAK',
  LB: 'LBP',
  LC: 'XCD',
  LI: 'CHF',
  LK: 'LKR',
  LR: 'LRD',
  LS: 'ZAR',
  LT: 'EUR',
  LU: 'EUR',
  LV: 'EUR',
  LY: 'LYD',
  MA: 'MAD',
  MC: 'EUR',
  MD: 'MDL',
  ME: 'EUR',
  MG: 'MGA',
  MH: 'USD',
  MK: 'MKD',
  ML: 'XOF',
  MM: 'MMK',
  MN: 'MNT',
  MO: 'MOP',
  MQ: 'EUR',
  MR: 'MRU',
  MT: 'EUR',
  MU: 'MUR',
  MV: 'MVR',
  MW: 'MWK',
  MX: 'MXN',
  MY: 'MYR',
  MZ: 'MZN',
  NA: 'NAD',
  NC: 'XPF',
  NE: 'XOF',
  NG: 'NGN',
  NI: 'NIO',
  NL: 'EUR',
  NO: 'NOK',
  NP: 'NPR',
  NR: 'AUD',
  NZ: 'NZD',
  OM: 'OMR',
  PA: 'PAB',
  PE: 'PEN',
  PF: 'XPF',
  PG: 'PGK',
  PH: 'PHP',
  PK: 'PKR',
  PL: 'PLN',
  PM: 'EUR',
  PR: 'USD',
  PS: 'ILS',
  PT: 'EUR',
  PW: 'USD',
  PY: 'PYG',
  QA: 'QAR',
  RE: 'EUR',
  RO: 'RON',
  RS: 'RSD',
  RU: 'RUB',
  RW: 'RWF',
  SA: 'SAR',
  SB: 'SBD',
  SC: 'SCR',
  SD: 'SDG',
  SE: 'SEK',
  SG: 'SGD',
  SI: 'EUR',
  SK: 'EUR',
  SL: 'SLE',
  SM: 'EUR',
  SN: 'XOF',
  SO: 'SOS',
  SR: 'SRD',
  SS: 'SSP',
  ST: 'STN',
  SV: 'USD',
  SY: 'SYP',
  SZ: 'SZL',
  TD: 'XAF',
  TG: 'XOF',
  TH: 'THB',
  TJ: 'TJS',
  TL: 'USD',
  TM: 'TMT',
  TN: 'TND',
  TO: 'TOP',
  TR: 'TRY',
  TT: 'TTD',
  TV: 'AUD',
  TW: 'TWD',
  TZ: 'TZS',
  UA: 'UAH',
  UG: 'UGX',
  US: 'USD',
  UY: 'UYU',
  UZ: 'UZS',
  VA: 'EUR',
  VC: 'XCD',
  VE: 'VES',
  VN: 'VND',
  VU: 'VUV',
  WF: 'XPF',
  WS: 'WST',
  XK: 'EUR',
  YE: 'YER',
  YT: 'EUR',
  ZA: 'ZAR',
  ZM: 'ZMW',
  ZW: 'ZWG',
});

const PREFERRED_COUNTRY_BY_CURRENCY_CODE: Readonly<Record<string, string>> = Object.freeze({
  AUD: 'AU',
  CHF: 'CH',
  DKK: 'DK',
  EUR: 'DE',
  GBP: 'GB',
  ILS: 'IL',
  USD: 'US',
  XAF: 'CM',
  XCD: 'AG',
  XOF: 'SN',
  XPF: 'PF',
  ZAR: 'ZA',
});

const normalizeCurrencyCode = (value?: string | null): string | undefined => {
  const normalizedValue = value?.trim().toUpperCase();
  return normalizedValue || undefined;
};

const extractCurrencyPart = (
  currencyCode: string,
  currencyDisplay: 'narrowSymbol' | 'symbol'
): string | undefined => {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .formatToParts(0)
      .find((part) => part.type === 'currency')
      ?.value?.trim();
  } catch {
    return undefined;
  }
};

const getCurrencySymbol = (currencyCode: string): string => {
  // Nearly every visit. Known here so the page doesn't start Intl for it.
  if (currencyCode === 'INR') return '₹';

  const narrowSymbol = extractCurrencyPart(currencyCode, 'narrowSymbol');
  const isAmbiguousSharedSymbol =
    narrowSymbol === 'Rs' || narrowSymbol === '₨' || narrowSymbol === 'Rs.';

  if (narrowSymbol && narrowSymbol !== currencyCode && !isAmbiguousSharedSymbol) {
    return narrowSymbol;
  }

  return extractCurrencyPart(currencyCode, 'symbol') ?? currencyCode;
};

const formatCountryCurrencyLabel = (
  countryName: string,
  currencyCode: string,
  currencySymbol: string
) => {
  return currencySymbol === currencyCode
    ? `${countryName} (${currencyCode})`
    : `${countryName} (${currencyCode} ${currencySymbol})`;
};

export const DEFAULT_COUNTRY_ISO2 = 'IN';

// Working out a currency's symbol is slow on phones, so each country is done when it is first
// asked for. A page needs one of them; only the open country list needs all.
const optionByIso2 = new Map<string, CountryCurrencyOption | undefined>();

const getOptionByIso2 = (iso2: string): CountryCurrencyOption | undefined => {
  if (!optionByIso2.has(iso2)) {
    const countryName = COUNTRY_NAME_BY_ISO2[iso2];
    const currencyCode = COUNTRY_CURRENCY_CODE_BY_ISO2[iso2];
    const currencySymbol = countryName && currencyCode ? getCurrencySymbol(currencyCode) : '';

    optionByIso2.set(
      iso2,
      currencySymbol
        ? {
            countryCode: iso2,
            countryName,
            currencyCode,
            currencySymbol,
            label: formatCountryCurrencyLabel(countryName, currencyCode, currencySymbol),
          }
        : undefined
    );
  }

  return optionByIso2.get(iso2);
};

export const getCountryCurrencyOptions = (): CountryCurrencyOption[] =>
  COUNTRY_RECORDS.map((country) => getOptionByIso2(country.iso2)).filter(
    (option): option is CountryCurrencyOption => Boolean(option)
  );

export const DEFAULT_COUNTRY_CURRENCY_OPTION = getOptionByIso2(
  DEFAULT_COUNTRY_ISO2
) as CountryCurrencyOption;

export const getCountryIso2 = (value?: string | null): string | undefined => {
  const normalizedValue = value?.trim();

  if (!normalizedValue) {
    return undefined;
  }

  if (normalizedValue.length === 2) {
    return normalizedValue.toUpperCase();
  }

  return COUNTRY_ISO2_BY_NAME[normalizedValue];
};

// Several countries share these codes.
const MAIN_COUNTRY_BY_DIAL_CODE: Readonly<Record<string, string>> = { '+1': 'US', '+7': 'RU' };

/** The country a mobile number belongs to. It can differ from the country of the address. */
export const getPhoneCountryIso2 = (
  dialCode?: string | null,
  addressCountry?: string | null
): string => {
  const addressIso2 = getCountryIso2(addressCountry) ?? DEFAULT_COUNTRY_ISO2;
  const digits = (dialCode ?? '').replace(/\D/g, '');

  if (!digits || countryRecordByIso2[addressIso2]?.dialCode === `+${digits}`) {
    return addressIso2;
  }

  return (
    MAIN_COUNTRY_BY_DIAL_CODE[`+${digits}`] ??
    COUNTRY_RECORDS.find((country) => country.dialCode === `+${digits}`)?.iso2 ??
    addressIso2
  );
};

export const getCountryName = (value?: string | null): string | undefined => {
  const normalizedValue = value?.trim();

  if (!normalizedValue) {
    return undefined;
  }

  if (normalizedValue.length === 2) {
    return COUNTRY_NAME_BY_ISO2[normalizedValue.toUpperCase()] ?? normalizedValue.toUpperCase();
  }

  return normalizedValue;
};

export const getCountryCurrencyOption = (
  value?: string | null
): CountryCurrencyOption | undefined => {
  const countryCode = getCountryIso2(value);
  return countryCode ? getOptionByIso2(countryCode) : undefined;
};

export const findCountryCurrencyOptionByCurrencyCode = (
  value?: string | null
): CountryCurrencyOption | undefined => {
  const currencyCode = normalizeCurrencyCode(value);

  if (!currencyCode) {
    return undefined;
  }

  const usesCurrency = (iso2?: string) =>
    Boolean(iso2) && COUNTRY_CURRENCY_CODE_BY_ISO2[iso2 as string] === currencyCode;
  const preferredCountryCode = PREFERRED_COUNTRY_BY_CURRENCY_CODE[currencyCode];
  const countryCode = usesCurrency(preferredCountryCode)
    ? preferredCountryCode
    : COUNTRY_RECORDS.find((country) => usesCurrency(country.iso2))?.iso2;

  return countryCode ? getOptionByIso2(countryCode) : undefined;
};
