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
  currencyName: string;
  currencySymbol: string;
  flagEmoji: string;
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

export const COUNTRY_NAMES = Object.freeze(COUNTRY_RECORDS.map((country) => country.name));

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
  currencyDisplay: 'name' | 'narrowSymbol' | 'symbol'
): string | undefined => {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currencyCode,
      currencyDisplay,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .formatToParts(currencyDisplay === 'name' ? 1 : 0)
      .find((part) => part.type === 'currency')
      ?.value?.trim();
  } catch {
    return undefined;
  }
};

const getCurrencyName = (currencyCode: string): string => {
  const currencyName = extractCurrencyPart(currencyCode, 'name');

  if (!currencyName) {
    return currencyCode;
  }

  return currencyName.charAt(0).toUpperCase() + currencyName.slice(1);
};

const getCurrencySymbol = (currencyCode: string): string => {
  const narrowSymbol = extractCurrencyPart(currencyCode, 'narrowSymbol');
  const isAmbiguousSharedSymbol =
    narrowSymbol === 'Rs' || narrowSymbol === '₨' || narrowSymbol === 'Rs.';

  if (narrowSymbol && narrowSymbol !== currencyCode && !isAmbiguousSharedSymbol) {
    return narrowSymbol;
  }

  return extractCurrencyPart(currencyCode, 'symbol') ?? currencyCode;
};

const getFlagEmoji = (countryCode: string): string => {
  const normalizedCountryCode = countryCode.trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(normalizedCountryCode)) {
    return '';
  }

  return Array.from(normalizedCountryCode)
    .map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
    .join('');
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

const uniqueCurrencyCodes = Array.from(new Set(Object.values(COUNTRY_CURRENCY_CODE_BY_ISO2))).sort(
  (left, right) => left.localeCompare(right)
);

const CURRENCY_NAME_BY_CODE: Readonly<Record<string, string>> = Object.freeze(
  uniqueCurrencyCodes.reduce<Record<string, string>>((accumulator, currencyCode) => {
    accumulator[currencyCode] = getCurrencyName(currencyCode);
    return accumulator;
  }, {})
);

const CURRENCY_SYMBOL_BY_CODE: Readonly<Record<string, string>> = Object.freeze(
  uniqueCurrencyCodes.reduce<Record<string, string>>((accumulator, currencyCode) => {
    accumulator[currencyCode] = getCurrencySymbol(currencyCode);
    return accumulator;
  }, {})
);

export const COUNTRY_CURRENCY_OPTIONS = Object.freeze(
  COUNTRY_RECORDS.map((country) => {
    const currencyCode = COUNTRY_CURRENCY_CODE_BY_ISO2[country.iso2];
    const currencyName = CURRENCY_NAME_BY_CODE[currencyCode] ?? currencyCode;
    const currencySymbol = CURRENCY_SYMBOL_BY_CODE[currencyCode] ?? currencyCode;

    return {
      countryCode: country.iso2,
      countryName: country.name,
      currencyCode,
      currencyName,
      currencySymbol,
      flagEmoji: getFlagEmoji(country.iso2),
      label: formatCountryCurrencyLabel(country.name, currencyCode, currencySymbol),
    };
  }).filter((option): option is CountryCurrencyOption => Boolean(option.currencyCode))
);

export const COUNTRY_CURRENCY_OPTION_BY_ISO2: Readonly<Record<string, CountryCurrencyOption>> =
  Object.freeze(
    COUNTRY_CURRENCY_OPTIONS.reduce<Record<string, CountryCurrencyOption>>(
      (accumulator, option) => {
        accumulator[option.countryCode] = option;
        return accumulator;
      },
      {}
    )
  );

const countryCurrencyOptionsByCurrencyCode = COUNTRY_CURRENCY_OPTIONS.reduce<
  Record<string, CountryCurrencyOption[]>
>((accumulator, option) => {
  if (!accumulator[option.currencyCode]) {
    accumulator[option.currencyCode] = [];
  }

  accumulator[option.currencyCode].push(option);
  return accumulator;
}, {});

const DEFAULT_COUNTRY_BY_CURRENCY_CODE: Readonly<Record<string, string>> = Object.freeze(
  Object.entries(countryCurrencyOptionsByCurrencyCode).reduce<Record<string, string>>(
    (accumulator, [currencyCode, options]) => {
      const preferredCountryCode = PREFERRED_COUNTRY_BY_CURRENCY_CODE[currencyCode];
      const preferredOption = options.find((option) => option.countryCode === preferredCountryCode);
      const defaultOption = preferredOption ?? options[0];

      if (defaultOption) {
        accumulator[currencyCode] = defaultOption.countryCode;
      }

      return accumulator;
    },
    {}
  )
);

export const DEFAULT_COUNTRY_ISO2 = 'IN';

export const DEFAULT_COUNTRY_CURRENCY_OPTION =
  COUNTRY_CURRENCY_OPTION_BY_ISO2[DEFAULT_COUNTRY_ISO2] ?? COUNTRY_CURRENCY_OPTIONS[0];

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
  return countryCode ? COUNTRY_CURRENCY_OPTION_BY_ISO2[countryCode] : undefined;
};

export const findCountryCurrencyOptionByCurrencyCode = (
  value?: string | null
): CountryCurrencyOption | undefined => {
  const currencyCode = normalizeCurrencyCode(value);

  if (!currencyCode) {
    return undefined;
  }

  const defaultCountryCode = DEFAULT_COUNTRY_BY_CURRENCY_CODE[currencyCode];
  if (defaultCountryCode) {
    return COUNTRY_CURRENCY_OPTION_BY_ISO2[defaultCountryCode];
  }

  return countryCurrencyOptionsByCurrencyCode[currencyCode]?.[0];
};
