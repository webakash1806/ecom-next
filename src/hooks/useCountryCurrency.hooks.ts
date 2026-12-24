import { useEffect, useState } from 'react';

import { STORAGE_KEYS } from '@/config/constants';
import {
  COUNTRY_CURRENCY_OPTIONS,
  type CountryCurrencyOption,
  DEFAULT_COUNTRY_CURRENCY_OPTION,
  findCountryCurrencyOptionByCurrencyCode,
  getCountryCurrencyOption,
  getCountryIso2,
} from '@/helpers/country.helpers';
import { useHydrated } from '@/hooks/useHydrated';

const getStoredCurrencySelection = (): string | null => {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.CURRENCY)?.trim().toUpperCase() ?? null;
  } catch {
    return null;
  }
};

const getStoredCountrySelection = (): string | null => {
  try {
    const countryCode = getCountryIso2(window.localStorage.getItem(STORAGE_KEYS.COUNTRY));
    return countryCode && getCountryCurrencyOption(countryCode) ? countryCode : null;
  } catch {
    return null;
  }
};

const resolveCountrySelection = (preferredCurrency?: string | null): string => {
  const storedCountrySelection = getStoredCountrySelection();
  const storedCurrencySelection = getStoredCurrencySelection();

  return (
    storedCountrySelection ??
    findCountryCurrencyOptionByCurrencyCode(storedCurrencySelection ?? preferredCurrency)
      ?.countryCode ??
    DEFAULT_COUNTRY_CURRENCY_OPTION.countryCode
  );
};

export const useCountryCurrencySelector = (preferredCurrency?: string | null) => {
  const hydrated = useHydrated();
  // The effect below applies the saved country right after a full page load.
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(() =>
    hydrated
      ? resolveCountrySelection(preferredCurrency)
      : DEFAULT_COUNTRY_CURRENCY_OPTION.countryCode
  );

  useEffect(() => {
    setSelectedCountryCode(resolveCountrySelection(preferredCurrency));
  }, [preferredCurrency]);

  const selectedOption =
    getCountryCurrencyOption(selectedCountryCode) ?? DEFAULT_COUNTRY_CURRENCY_OPTION;

  const selectCountry = (countryCode: string): CountryCurrencyOption | null => {
    const normalizedCountryCode = getCountryIso2(countryCode);
    const nextOption = normalizedCountryCode
      ? getCountryCurrencyOption(normalizedCountryCode)
      : undefined;

    if (!nextOption) {
      return null;
    }

    setSelectedCountryCode(nextOption.countryCode);

    try {
      window.localStorage.setItem(STORAGE_KEYS.COUNTRY, nextOption.countryCode);
      window.localStorage.setItem(STORAGE_KEYS.CURRENCY, nextOption.currencyCode);
    } catch {
      // Ignore storage failures and keep the in-memory selection for the active session.
    }

    return nextOption;
  };

  return {
    options: COUNTRY_CURRENCY_OPTIONS,
    selectedCountryCode: selectedOption.countryCode,
    selectedOption,
    selectCountry,
  };
};
