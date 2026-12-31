import React, { Suspense, lazy, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { FlagImage } from 'react-international-phone';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  ChevronDown,
  Grid2x2,
  Heart,
  Mail,
  Menu,
  Phone,
  Search,
  ShoppingCart,
  Truck,
  User,
  X,
} from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import StoreLogo from '@/components/StoreLogo';
import { ShopContactContext, showNumber } from '@/components/shop-contact';
import { getProductDisplayPrice, getProductImageUrl } from '@/components/shop/shop-product.helpers';
import { SHOP_DEFAULT_SORT, SHOP_PAGE_SIZE } from '@/components/shop/shop.constants';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from '@/components/ui/select';
import { getAuthPath, getAuthenticatedFirstName } from '@/helpers/auth.helpers';
import { getCountryCurrencyOptions } from '@/helpers/country.helpers';
import { SHOP_PATH, getProductPath } from '@/helpers/catalog.helpers';
import { debounce } from '@/helpers/timing.helpers';
import { useCartQuery } from '@/hooks/useCart.hooks';
import { useProductsQuery } from '@/hooks/useCatalog.hooks';
import { useCountryCurrencySelector } from '@/hooks/useCountryCurrency.hooks';
import { useUpdateMyDetailsMutation } from '@/hooks/useUser.hooks';
import { useWishlistQuery } from '@/hooks/useWishlist.hooks';
import { prefetchRouteByHref } from '@/routing/route-modules';
import { appApi } from '@/store/api/appApi';
import { catalogApi } from '@/store/api/catalogApi';
import { dealOfTheDayApi } from '@/store/api/dealOfTheDayApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { setCurrency } from '@/store/slices/currencySlice';

const CategoryTreeDropdown = lazy(() => import('@/components/header/CategoryTreeDropdown'));

type GoogleTranslateWindow = Window & {
  googleTranslateElementInit?: () => void;
  google?: {
    translate?: {
      TranslateElement?: new (
        options: {
          pageLanguage: string;
          includedLanguages?: string;
          autoDisplay?: boolean;
        },
        elementId: string
      ) => void;
    };
  };
};

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: SHOP_PATH },
  { label: 'Categories', to: '/categories' },
  { label: 'Brands', to: '/brands' },
  { label: 'Contact', to: '/contact' },
  { label: 'On Sale', to: '/on-sale' },
  { label: 'New Arrivals', to: `${SHOP_PATH}?sortBy=createdAt:desc` },
  { label: 'Deal Of The Day', to: '/deal-of-the-day' },
];

const indianLanguageOptions = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'bn', label: 'Bengali' },
  { value: 'ta', label: 'Tamil' },
  { value: 'te', label: 'Telugu' },
  { value: 'mr', label: 'Marathi' },
  { value: 'gu', label: 'Gujarati' },
  { value: 'kn', label: 'Kannada' },
  { value: 'ml', label: 'Malayalam' },
  { value: 'pa', label: 'Punjabi' },
  { value: 'or', label: 'Odia' },
  { value: 'ur', label: 'Urdu' },
];

const foreignLanguageOptions = [
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'es', label: 'Spanish' },
  { value: 'it', label: 'Italian' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'ru', label: 'Russian' },
  { value: 'ar', label: 'Arabic' },
  { value: 'zh-CN', label: 'Chinese (Simplified)' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'tr', label: 'Turkish' },
  { value: 'nl', label: 'Dutch' },
];
const translateLanguageCodes = [...indianLanguageOptions, ...foreignLanguageOptions]
  .map((item) => item.value)
  .join(',');
const allLanguageOptions = [...indianLanguageOptions, ...foreignLanguageOptions];

const Header: React.FC = () => {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const contact = useContext(ShopContactContext);
  const user = useAppSelector(selectUser);
  const cartQuery = useCartQuery(Boolean(user));
  const wishlistQuery = useWishlistQuery({ page: 1, limit: 1 }, Boolean(user));
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isMobileCategoryDropdownOpen, setIsMobileCategoryDropdownOpen] = useState(false);
  const headerPrefetchCacheRef = useRef<Set<string>>(new Set());
  const desktopSearchContainerRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchContainerRef = useRef<HTMLDivElement | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [shouldLoadTranslate, setShouldLoadTranslate] = useState(false);
  // A closed Select still builds all its rows (240 countries with flags) while the page loads.
  // These lists are built when the buyer first reaches for them.
  const [hasCountryList, setHasCountryList] = useState(false);
  const [hasLanguageList, setHasLanguageList] = useState(false);
  const updateMyDetailsMutation = useUpdateMyDetailsMutation();
  const {
    selectedCountryCode,
    selectedOption: selectedCountryCurrencyOption,
    selectCountry,
  } = useCountryCurrencySelector(user?.preferredCurrency);
  const firstName = getAuthenticatedFirstName(user);
  const currentProductSearch = useMemo(() => {
    if (pathname !== SHOP_PATH) {
      return '';
    }

    return new URLSearchParams(search).get('search')?.trim() ?? '';
  }, [pathname, search]);
  const [searchInputValue, setSearchInputValue] = useState(currentProductSearch);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(currentProductSearch);
  const [isSearchResultsOpen, setIsSearchResultsOpen] = useState(false);
  const debouncedHeaderSearchUpdate = useMemo(
    () =>
      debounce((value: string) => {
        setDebouncedSearchTerm(value);
      }, 400),
    []
  );

  useEffect(() => {
    const searchParams = new URLSearchParams(search);
    const hasSearchParam = searchParams.has('search');
    const isShopPage = pathname === SHOP_PATH;

    if (isShopPage && hasSearchParam) {
      const searchTerm = searchParams.get('search') || '';
      // eslint-disable-next-line
      setSearchInputValue(searchTerm);
      setDebouncedSearchTerm(searchTerm);
    } else {
      setSearchInputValue('');
      setDebouncedSearchTerm('');
    }

    debouncedHeaderSearchUpdate.cancel();
    setIsSearchResultsOpen(false);
    setIsSearchOpen(false);
  }, [pathname, search, debouncedHeaderSearchUpdate]);

  useEffect(() => {
    return () => {
      debouncedHeaderSearchUpdate.cancel();
    };
  }, [debouncedHeaderSearchUpdate]);
  const shouldFetchSearchResults = debouncedSearchTerm.length >= 2;
  const headerSearchQuery = useProductsQuery(
    {
      page: 1,
      limit: 8,
      sortBy: 'name:asc',
      search: debouncedSearchTerm,
    },
    shouldFetchSearchResults
  );
  const headerSearchResults = headerSearchQuery.data?.results ?? [];
  const headerSearchCurrency = headerSearchQuery.data?.currency;
  const selectedCountryTriggerCompactLabel = `${selectedCountryCurrencyOption.countryName} (${selectedCountryCurrencyOption.currencyCode})`;
  const selectedLanguageLabel =
    allLanguageOptions.find((language) => language.value === selectedLanguage)?.label ??
    selectedLanguage;
  const cartItemCount = cartQuery.data?.itemCount ?? 0;
  const cartBadgeLabel = cartItemCount > 99 ? '99+' : String(cartItemCount);
  const wishlistItemCount = wishlistQuery.data?.totalResults ?? 0;
  const wishlistBadgeLabel = wishlistItemCount > 99 ? '99+' : String(wishlistItemCount);
  const isCountrySelectionDisabled = updateMyDetailsMutation.isPending;

  useEffect(() => {
    return () => {
      debouncedHeaderSearchUpdate.cancel();
    };
  }, [debouncedHeaderSearchUpdate]);

  useEffect(() => {
    const handleDocumentPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (desktopSearchContainerRef.current?.contains(target)) {
        return;
      }

      if (mobileSearchContainerRef.current?.contains(target)) {
        return;
      }

      setIsSearchResultsOpen(false);
    };

    document.addEventListener('pointerdown', handleDocumentPointerDown, true);

    return () => {
      document.removeEventListener('pointerdown', handleDocumentPointerDown, true);
    };
  }, []);

  useEffect(() => {
    if (!shouldLoadTranslate) {
      return;
    }

    const typedWindow = window as GoogleTranslateWindow;
    const callbackName = 'googleTranslateElementInit';
    const scriptId = 'google-translate-script';

    typedWindow.googleTranslateElementInit = () => {
      if (!typedWindow.google?.translate?.TranslateElement) {
        return;
      }

      const translateContainer = document.getElementById('google_translate_element');
      if (!translateContainer || translateContainer.childElementCount > 0) {
        return;
      }

      new typedWindow.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: translateLanguageCodes,
          autoDisplay: false,
        },
        'google_translate_element'
      );

      if (selectedLanguage !== 'en') {
        window.setTimeout(() => {
          const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
          if (!combo) {
            return;
          }

          combo.value = selectedLanguage;
          combo.dispatchEvent(new Event('change'));
        }, 0);
      }
    };

    const existingScript = document.getElementById(scriptId);
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://translate.google.com/translate_a/element.js?cb=${callbackName}`;
      script.async = true;
      document.body.appendChild(script);
    } else if (typedWindow.google?.translate?.TranslateElement) {
      typedWindow.googleTranslateElementInit?.();
    }

    return () => {
      delete typedWindow.googleTranslateElementInit;
    };
  }, [selectedLanguage, shouldLoadTranslate]);

  useEffect(() => {
    if (!shouldLoadTranslate) {
      return;
    }

    const hideTranslateBanner = () => {
      const selectors = [
        '.goog-te-banner-frame',
        'iframe.goog-te-banner-frame',
        '.VIpgJd-ZVi9od-ORHb-OEVmcd',
        '.VIpgJd-ZVi9od-aZ2wEe-wOHMyf',
      ];

      selectors.forEach((selector) => {
        document.querySelectorAll<HTMLElement>(selector).forEach((node) => {
          node.style.setProperty('display', 'none', 'important');
          node.style.setProperty('visibility', 'hidden', 'important');
          node.style.setProperty('height', '0', 'important');
        });
      });

      document.body.style.setProperty('top', '0px', 'important');
    };

    hideTranslateBanner();
    const observer = new MutationObserver(hideTranslateBanner);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [shouldLoadTranslate]);

  const applyGoogleTranslateLanguage = (languageCode: string) => {
    const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
    if (!combo) {
      return false;
    }

    combo.value = languageCode;
    combo.dispatchEvent(new Event('change'));
    return true;
  };

  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);
    if (languageCode !== 'en') {
      setShouldLoadTranslate(true);
    }

    if (applyGoogleTranslateLanguage(languageCode)) {
      return;
    }

    window.setTimeout(() => {
      applyGoogleTranslateLanguage(languageCode);
    }, 300);
  };

  const invalidateCurrencyAwareData = () => {
    dispatch(appApi.util.invalidateTags(['Catalog', 'Cart', 'Orders', 'Payments', 'Wishlist']));
  };

  const normalizeProductListingPageForCurrencyChange = () => {
    const searchParams = new URLSearchParams(search);
    const currentPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
    const hasLaterPage = pathname === SHOP_PATH && currentPage > 1;
    // A price filter was typed in the old currency; 5000 rupees must not become 5000 dollars.
    const hasPriceFilter = searchParams.has('minPrice') || searchParams.has('maxPrice');
    if (!hasLaterPage && !hasPriceFilter) {
      return;
    }

    searchParams.delete('minPrice');
    searchParams.delete('maxPrice');
    searchParams.set('page', '1');

    navigate(
      {
        pathname,
        search: searchParams.toString(),
      },
      { replace: true }
    );
  };

  const handleCountryChange = async (countryCode: string) => {
    if (countryCode === selectedCountryCode) {
      return;
    }

    const nextCountryCurrencyOption = selectCountry(countryCode);
    if (!nextCountryCurrencyOption) {
      return;
    }

    // Publish the new currency to the store. Anything that prices in the active currency
    // subscribes to this - RTK Query cache keys and the checkout quote both key off it -
    // so they re-fetch on their own rather than relying on the broadcast below.
    dispatch(setCurrency(nextCountryCurrencyOption.currencyCode));

    normalizeProductListingPageForCurrencyChange();
    invalidateCurrencyAwareData();

    if (!user) {
      return;
    }

    try {
      await updateMyDetailsMutation.mutateAsync({
        preferredCurrency: nextCountryCurrencyOption.currencyCode,
      });
    } catch {
      // Keep using the locally selected currency even if profile preference sync fails.
    }
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedSearch = searchInputValue.trim();
    debouncedHeaderSearchUpdate.cancel();
    setDebouncedSearchTerm(normalizedSearch);
    setIsSearchResultsOpen(Boolean(normalizedSearch));
  };

  const handleHeaderSearchInputChange = (nextValue: string) => {
    setSearchInputValue(nextValue);
    setIsSearchResultsOpen(true);
    const normalizedSearch = nextValue.trim();
    if (!normalizedSearch) {
      debouncedHeaderSearchUpdate.cancel();
      setDebouncedSearchTerm('');
      return;
    }
    debouncedHeaderSearchUpdate(normalizedSearch);
  };

  const handleSearchResultSelect = () => {
    setIsSearchResultsOpen(false);
    setIsSearchOpen(false);
  };

  const prefetchHeaderNavigation = (href: string) => {
    if (!href || typeof window === 'undefined') {
      return;
    }

    let normalizedHref = href;
    let parsedUrl: URL;

    try {
      parsedUrl = new URL(href, window.location.origin);
      normalizedHref = `${parsedUrl.pathname}${parsedUrl.search}`;
    } catch {
      return;
    }

    if (headerPrefetchCacheRef.current.has(normalizedHref)) {
      return;
    }

    headerPrefetchCacheRef.current.add(normalizedHref);
    void prefetchRouteByHref(normalizedHref);

    const pathnameForPrefetch = parsedUrl.pathname.replace(/(.)\/+$/, '$1');

    if (pathnameForPrefetch === SHOP_PATH) {
      const searchTerm = parsedUrl.searchParams.get('search')?.trim();
      const condition =
        parsedUrl.searchParams.get('condition')?.trim() ??
        parsedUrl.searchParams.get('conditional')?.trim();
      const categoryIdRaw = parsedUrl.searchParams.get('categoryId');
      const categoryId = categoryIdRaw ? Number.parseInt(categoryIdRaw, 10) : Number.NaN;

      dispatch(
        catalogApi.util.prefetch(
          'getProducts',
          {
            page: 1,
            limit: SHOP_PAGE_SIZE,
            sortBy: SHOP_DEFAULT_SORT,
            ...(searchTerm ? { search: searchTerm } : {}),
            ...(condition ? { condition } : {}),
            ...(Number.isFinite(categoryId) && categoryId > 0 ? { categoryId } : {}),
          },
          { force: false }
        )
      );
      dispatch(catalogApi.util.prefetch('getBrands', undefined, { force: false }));
      dispatch(catalogApi.util.prefetch('getCategoriesTree', undefined, { force: false }));
      return;
    }

    if (pathnameForPrefetch.startsWith('/product/')) {
      const productSlug = pathnameForPrefetch.slice('/product/'.length).trim();
      if (productSlug) {
        dispatch(catalogApi.util.prefetch('getProductBySlug', productSlug, { force: false }));
      }
      return;
    }

    if (pathnameForPrefetch === '/brands') {
      dispatch(catalogApi.util.prefetch('getBrands', undefined, { force: false }));
      return;
    }

    if (pathnameForPrefetch === '/categories') {
      dispatch(catalogApi.util.prefetch('getCategoriesTree', undefined, { force: false }));
      return;
    }

    if (pathnameForPrefetch === '/deal-of-the-day') {
      dispatch(dealOfTheDayApi.util.prefetch('getActiveDeals', undefined, { force: false }));
    }
  };

  const handleClearSearchInput = () => {
    setSearchInputValue('');
    debouncedHeaderSearchUpdate.cancel();
    setDebouncedSearchTerm('');
    setIsSearchResultsOpen(false);
  };

  const renderSearchResultsDropdown = () => {
    if (!isSearchResultsOpen) {
      return null;
    }

    const normalizedSearch = searchInputValue.trim();

    if (!normalizedSearch) {
      return (
        <div className="absolute top-full z-[90] mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xl">
          Start typing to search products.
        </div>
      );
    }

    if (!shouldFetchSearchResults) {
      return (
        <div className="absolute top-full z-[90] mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xl">
          Type at least 2 characters.
        </div>
      );
    }

    if (headerSearchQuery.isFetching) {
      return (
        <div className="absolute top-full z-[90] mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xl">
          Searching products...
        </div>
      );
    }

    if (headerSearchQuery.isError) {
      return (
        <div className="absolute top-full z-[90] mt-2 w-full rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700 shadow-xl">
          Unable to load search results right now.
        </div>
      );
    }

    if (!headerSearchResults.length) {
      return (
        <div className="absolute top-full z-[90] mt-2 w-full rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 shadow-xl">
          No products found for "{normalizedSearch}".
        </div>
      );
    }

    return (
      <div
        className="absolute top-full z-[90] mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        data-lenis-prevent=""
      >
        <ul className="max-h-[24rem] overflow-y-auto py-1" data-lenis-prevent="">
          {headerSearchResults.map((product) => (
            <li key={product.id}>
              <PrefetchLink
                to={getProductPath(product.slug)}
                onClick={handleSearchResultSelect}
                className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-slate-50"
              >
                <img
                  sizes="44px"
                  srcSet={product.primaryImage?.srcSet ?? undefined}
                  src={getProductImageUrl(product)}
                  alt={product.primaryImage?.altText || product.name}
                  className="h-11 w-11 rounded-md border border-slate-200 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{product.name}</p>
                  <p className="text-xs font-medium text-slate-500">
                    {getProductDisplayPrice(product, headerSearchCurrency)}
                  </p>
                </div>
              </PrefetchLink>
            </li>
          ))}
          {headerSearchQuery.data?.totalResults !== undefined &&
            headerSearchQuery.data.totalResults > headerSearchResults.length && (
              <li className="border-t border-slate-100">
                <PrefetchLink
                  to={`${SHOP_PATH}?search=${encodeURIComponent(normalizedSearch)}`}
                  onClick={handleSearchResultSelect}
                  className="text-primary block w-full px-3 py-3 text-center text-sm font-semibold transition-colors hover:bg-slate-50"
                >
                  Show all {headerSearchQuery.data.totalResults} products
                </PrefetchLink>
              </li>
            )}
        </ul>
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white shadow-lg shadow-slate-400/60">
      <div className="overflow-hidden bg-[#04528e] py-0.5 text-xs text-white">
        <div className="mx-auto flex h-8 w-full max-w-[1400px] items-center justify-between gap-3 px-3 lg:px-8">
          <div className="hidden items-center gap-5 lg:flex">
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-2 text-white/95 transition-colors hover:text-white"
              >
                <Mail size={14} />
                <span className="font-medium">{contact.email}</span>
              </a>
            )}
            {contact.whatsapp && (
              <a
                href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp ${showNumber(contact.whatsapp)}`}
                className="flex items-center gap-2 transition-colors hover:text-white"
              >
                <FaWhatsapp size={16} className="text-[#25D366]" aria-hidden="true" />
                <span className="font-semibold">{showNumber(contact.whatsapp)}</span>
              </a>
            )}
            {contact.phone && (
              <a
                href={`tel:${contact.phone}`}
                className="flex items-center gap-2 transition-colors hover:text-white"
              >
                <Phone size={14} />
                <span className="font-semibold">{showNumber(contact.phone)}</span>
              </a>
            )}
          </div>
          <div
            className="notranslate flex w-full min-w-0 items-center gap-2 lg:w-auto lg:justify-end lg:gap-3"
            translate="no"
          >
            <div className="min-w-0 flex-1 lg:flex-none">
              <Select
                value={selectedCountryCode}
                onValueChange={(value) => {
                  void handleCountryChange(value);
                }}
                onOpenChange={() => setHasCountryList(true)}
                disabled={isCountrySelectionDisabled}
              >
                <SelectTrigger
                  aria-label="Select country and currency"
                  onFocus={() => setHasCountryList(true)}
                  translate="no"
                  className="h-8 w-full min-w-0 border-sky-100 bg-white py-1 text-xs font-semibold text-slate-700 shadow-none focus-visible:ring-0 lg:min-w-[220px] lg:min-w-[260px]"
                >
                  <div className="flex w-full min-w-0 items-center gap-2 overflow-hidden text-left whitespace-nowrap">
                    <FlagImage
                      iso2={selectedCountryCurrencyOption.countryCode.toLowerCase() as never}
                      size="1rem"
                      alt=""
                      aria-hidden="true"
                    />
                    <span className="block min-w-0 truncate sm:hidden">
                      {selectedCountryTriggerCompactLabel}
                    </span>
                    <span className="hidden min-w-0 truncate sm:block">
                      {selectedCountryCurrencyOption.label}
                    </span>
                  </div>
                </SelectTrigger>
                {hasCountryList ? (
                  <SelectContent
                    className="notranslate z-[110] max-h-80 max-w-[calc(100vw-1rem)] min-w-[min(20rem,calc(100vw-1rem))]"
                    translate="no"
                  >
                    {getCountryCurrencyOptions().map((countryCurrencyOption) => (
                      <SelectItem
                        key={countryCurrencyOption.countryCode}
                        value={countryCurrencyOption.countryCode}
                        className="notranslate flex-row items-center"
                        translate="no"
                      >
                        <span className="inline-flex w-full min-w-0 items-center gap-2">
                          <FlagImage
                            iso2={countryCurrencyOption.countryCode.toLowerCase() as never}
                            size="1rem"
                            alt=""
                            aria-hidden="true"
                          />
                          <span className="min-w-0 truncate">{countryCurrencyOption.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                ) : null}
              </Select>
            </div>

            <div className="min-w-0 flex-1 lg:flex-none">
              <Select
                value={selectedLanguage}
                onValueChange={handleLanguageChange}
                onOpenChange={(isOpen) => {
                  setHasLanguageList(true);
                  if (isOpen) {
                    setShouldLoadTranslate(true);
                  }
                }}
              >
                <SelectTrigger
                  aria-label="Select language"
                  onFocus={() => setHasLanguageList(true)}
                  translate="no"
                  className="h-8 w-full min-w-0 border-sky-100 bg-white py-1 text-xs font-semibold text-slate-700 shadow-none focus-visible:ring-0 lg:max-w-[190px] lg:min-w-[145px]"
                >
                  <span className="truncate text-left">{selectedLanguageLabel}</span>
                </SelectTrigger>
                {hasLanguageList ? (
                  <SelectContent
                    className="notranslate z-[110] max-h-72 max-w-[calc(100vw-1rem)]"
                    translate="no"
                  >
                    <SelectGroup>
                      <SelectLabel className="notranslate" translate="no">
                        Indian Languages
                      </SelectLabel>
                      {indianLanguageOptions.map((language) => (
                        <SelectItem
                          key={language.value}
                          value={language.value}
                          className="notranslate"
                          translate="no"
                        >
                          {language.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel className="notranslate" translate="no">
                        International Languages
                      </SelectLabel>
                      {foreignLanguageOptions.map((language) => (
                        <SelectItem
                          key={language.value}
                          value={language.value}
                          className="notranslate"
                          translate="no"
                        >
                          {language.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                ) : null}
              </Select>
            </div>
          </div>
        </div>
      </div>
      <div id="google_translate_element" className="hidden" />

      <div className="bg-white px-3 py-1.5 lg:px-8 lg:py-1">
        <div className="mx-auto flex w-full max-w-[1400px] items-center gap-3 max-[380px]:gap-1.5 lg:gap-6">
          <button
            type="button"
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMenuOpen}
            className="rounded-md p-1 text-slate-700 transition-colors hover:bg-slate-100 lg:hidden"
            onClick={() => {
              if (isMenuOpen) {
                setIsMobileCategoryDropdownOpen(false);
              }

              setIsMenuOpen((prev) => !prev);
            }}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          <PrefetchLink to="/" className="shrink-0">
            <StoreLogo className="h-10 w-auto max-w-[40vw] object-contain lg:h-16 lg:max-w-60" />
          </PrefetchLink>

          <div ref={desktopSearchContainerRef} className="relative hidden flex-1 lg:block">
            <form className="flex items-stretch" onSubmit={handleSearchSubmit}>
              <Input
                type="text"
                name="search"
                value={searchInputValue}
                onFocus={() => setIsSearchResultsOpen(true)}
                onChange={(event) => handleHeaderSearchInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setIsSearchResultsOpen(false);
                  }
                }}
                placeholder="Search by name or SKU"
                autoComplete="off"
                className="rounded-r-none"
              />
              {searchInputValue.trim() ? (
                <button
                  type="button"
                  onClick={handleClearSearchInput}
                  aria-label="Clear search"
                  className="flex h-auto items-center justify-center border-y border-slate-300 bg-white px-3 text-slate-500 transition-colors hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Search"
                className="flex items-center justify-center rounded-r-lg bg-[#1f5f9f] px-5 text-white transition-colors hover:bg-[#1a548f]"
              >
                <Search size={22} />
              </button>
            </form>
            {renderSearchResultsDropdown()}
          </div>

          <div className="ml-auto flex items-center gap-2 max-[380px]:gap-1 lg:hidden">
            <button
              type="button"
              aria-label={isSearchOpen ? 'Close search' : 'Open search'}
              aria-expanded={isSearchOpen}
              className="rounded-full p-2 text-slate-700 transition-colors hover:bg-slate-100"
              onClick={() =>
                setIsSearchOpen((prev) => {
                  const next = !prev;
                  if (!next) {
                    setIsSearchResultsOpen(false);
                  }

                  return next;
                })
              }
            >
              <Search size={20} />
            </button>
            {user ? (
              <PrefetchLink
                to="/profile"
                aria-label="My account"
                className="rounded-full border border-slate-300 p-2 text-slate-700 transition-colors hover:bg-slate-100"
              >
                <User size={18} />
              </PrefetchLink>
            ) : (
              <div className="flex items-center gap-1">
                <PrefetchLink
                  to={getAuthPath('login', `${pathname}${search}`)}
                  className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Login
                </PrefetchLink>
                <PrefetchLink
                  to={getAuthPath('register', `${pathname}${search}`)}
                  className="rounded-md bg-[#1f5f9f] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1a548f] max-[350px]:hidden"
                >
                  Signup
                </PrefetchLink>
              </div>
            )}
            <PrefetchLink
              to="/cart"
              className="relative rounded-full border border-slate-300 p-2 text-slate-700"
            >
              <ShoppingCart size={18} />
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1f5f9f] text-[9px] font-bold text-white">
                {cartBadgeLabel}
              </span>
            </PrefetchLink>
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <PrefetchLink
              to={user ? '/profile?tab=track' : '/auth?returnTo=/profile%3Ftab%3Dtrack'}
              className="flex items-center gap-2 rounded-full px-2 py-2 text-slate-700 transition-colors hover:bg-slate-100"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                <Truck size={20} />
              </span>
              <span className="text-xs font-semibold whitespace-nowrap">Track Order</span>
            </PrefetchLink>

            <PrefetchLink
              to={user ? '/profile?tab=wishlist' : '/auth?returnTo=/profile%3Ftab%3Dwishlist'}
              className="flex items-center gap-2 rounded-full px-2 py-2 text-slate-700 transition-colors hover:bg-slate-100"
            >
              <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                <Heart size={20} />
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1f5f9f] text-[10px] font-bold text-white">
                  {wishlistBadgeLabel}
                </span>
              </span>
              <span className="text-xs font-semibold whitespace-nowrap">Wishlist</span>
            </PrefetchLink>

            {user ? (
              <PrefetchLink
                to="/profile"
                className="hidden items-center gap-1 rounded-md px-2 py-1 text-slate-700 transition-colors hover:bg-slate-100 lg:flex"
              >
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-[10px] text-slate-500">Hello</span>
                  <span className="text-xs font-bold text-slate-800">{firstName || 'Account'}</span>
                </div>
                <ChevronDown size={14} className="opacity-70" />
              </PrefetchLink>
            ) : (
              <div className="hidden items-center gap-2 lg:flex">
                <PrefetchLink
                  to={getAuthPath('login', `${pathname}${search}`)}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Login
                </PrefetchLink>
                <PrefetchLink
                  to={getAuthPath('register', `${pathname}${search}`)}
                  className="rounded-md bg-[#1f5f9f] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1a548f]"
                >
                  Signup
                </PrefetchLink>
              </div>
            )}

            <PrefetchLink
              to="/cart"
              className="group relative hidden items-center rounded-full p-2 text-slate-700 transition-colors hover:bg-slate-100 lg:flex"
            >
              <div className="relative">
                <ShoppingCart size={24} />
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#1f5f9f] text-[9px] font-bold text-white">
                  {cartBadgeLabel}
                </span>
              </div>
            </PrefetchLink>
          </div>
        </div>

        {isSearchOpen && (
          <div
            ref={mobileSearchContainerRef}
            className="relative mx-auto mt-3 w-full max-w-[1400px] lg:hidden"
          >
            <form className="flex items-stretch" onSubmit={handleSearchSubmit}>
              <Input
                type="text"
                name="search"
                value={searchInputValue}
                onFocus={() => setIsSearchResultsOpen(true)}
                onChange={(event) => handleHeaderSearchInputChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setIsSearchResultsOpen(false);
                  }
                }}
                placeholder="Search by name or SKU"
                autoFocus
                autoComplete="off"
                className="rounded-r-none"
              />
              {searchInputValue.trim() ? (
                <button
                  type="button"
                  onClick={handleClearSearchInput}
                  aria-label="Clear search"
                  className="flex h-auto items-center justify-center border-y border-slate-300 bg-white px-3 text-slate-500 transition-colors hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              ) : null}
              <button
                type="submit"
                aria-label="Search"
                className="flex items-center justify-center rounded-r-lg bg-[#1f5f9f] px-4 text-white transition-colors hover:bg-[#1a548f]"
              >
                <Search size={18} />
              </button>
            </form>
            {renderSearchResultsDropdown()}
          </div>
        )}
      </div>

      <div className="overflow-visible bg-[#1f5f9f] px-3 py-0.5 lg:h-11 lg:px-8 lg:py-0">
        <div className="mx-auto w-full max-w-[1400px]">
          <div className="hidden h-10 min-w-0 items-center lg:flex">
            <div
              className="relative shrink-0"
              onMouseEnter={() => {
                prefetchHeaderNavigation('/categories');
                setIsCategoryDropdownOpen(true);
              }}
              onMouseLeave={() => setIsCategoryDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                aria-expanded={isCategoryDropdownOpen}
                className="flex h-9 w-[320px] items-center justify-between rounded-sm bg-white px-5 text-[#1f5f9f]"
              >
                <span className="flex items-center gap-3">
                  <Grid2x2 size={20} />
                  <span className="text-sm font-semibold">Categories</span>
                </span>
                <ChevronDown
                  size={18}
                  className={`transition-transform ${isCategoryDropdownOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <div
                className={`absolute top-full left-0 z-30 mt-1 w-fit max-w-[calc(100vw-2rem)] overflow-x-auto rounded-md bg-white shadow-lg transition-all ${
                  isCategoryDropdownOpen
                    ? 'visible translate-y-0 opacity-100'
                    : 'pointer-events-none invisible -translate-y-1 opacity-0'
                }`}
                data-lenis-prevent=""
              >
                {isCategoryDropdownOpen ? (
                  <Suspense
                    fallback={
                      <div className="grid w-[640px] grid-cols-2 border border-slate-200 bg-[#f1f1f1] p-3">
                        <div className="h-40 animate-pulse rounded-md bg-slate-200" />
                        <div className="h-40 animate-pulse rounded-md bg-slate-200" />
                      </div>
                    }
                  >
                    <CategoryTreeDropdown onNavigate={() => setIsCategoryDropdownOpen(false)} />
                  </Suspense>
                ) : null}
              </div>
            </div>
            <nav className="ml-4 flex min-w-0 flex-1 items-center gap-6 overflow-x-auto [scrollbar-width:none] xl:ml-8 xl:gap-10 [&::-webkit-scrollbar]:hidden">
              {navLinks.map((link) => (
                <PrefetchLink
                  key={link.label}
                  to={link.to}
                  onMouseEnter={() => prefetchHeaderNavigation(link.to)}
                  onFocus={() => prefetchHeaderNavigation(link.to)}
                  onTouchStart={() => prefetchHeaderNavigation(link.to)}
                  className="shrink-0 text-sm font-medium text-white transition-colors hover:text-white/80"
                >
                  {link.label}
                </PrefetchLink>
              ))}
            </nav>
          </div>

          <div className="lg:hidden">
            {isMenuOpen && (
              <nav className="flex flex-col py-2">
                <button
                  type="button"
                  onClick={() => setIsMobileCategoryDropdownOpen((prev) => !prev)}
                  aria-expanded={isMobileCategoryDropdownOpen}
                  className="mb-1 flex w-full items-center justify-between rounded-md bg-white px-4 py-2 text-sm font-semibold text-[#1f5f9f]"
                >
                  <span className="flex items-center gap-2">
                    <Grid2x2 size={18} />
                    Categories
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${isMobileCategoryDropdownOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isMobileCategoryDropdownOpen && (
                  <div className="mb-2">
                    <Suspense
                      fallback={
                        <div className="space-y-2 rounded-md bg-white px-2 py-2">
                          {Array.from({ length: 6 }).map((_, index) => (
                            <div
                              key={`mobile-category-skeleton-${index}`}
                              className="h-10 animate-pulse rounded-md bg-slate-200"
                            />
                          ))}
                        </div>
                      }
                    >
                      <CategoryTreeDropdown
                        variant="mobile"
                        onNavigate={() => {
                          setIsMobileCategoryDropdownOpen(false);
                          setIsMenuOpen(false);
                        }}
                      />
                    </Suspense>
                  </div>
                )}
                {navLinks.map((link) => (
                  <PrefetchLink
                    key={link.label}
                    to={link.to}
                    onMouseEnter={() => prefetchHeaderNavigation(link.to)}
                    onFocus={() => prefetchHeaderNavigation(link.to)}
                    onTouchStart={() => prefetchHeaderNavigation(link.to)}
                    className="rounded-md px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {link.label}
                  </PrefetchLink>
                ))}
              </nav>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
