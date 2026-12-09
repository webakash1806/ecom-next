'use client';

import { cn } from '../lib/utils';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
  CreditCard,
  Info,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Store,
  TicketPercent,
  Trash2,
  Truck,
} from 'lucide-react';

const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';
import AddressFormDrawer from '@/components/profile/AddressFormDrawer';
import { COUNTRY_OPTIONS } from '@/components/profile/profile.constants';
import type { UserAddress } from '@/components/profile/profile.types';
import { formatAddressEnumLabel } from '@/components/profile/profile.utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getVariationLabel } from '@/helpers/catalog.helpers';
import { EMAIL_REGEX, getFullPhoneNumberError, normalizeEmail } from '@/helpers/contact.helpers';
import {
  COUNTRY_DIAL_CODE_BY_NAME,
  getCountryIso2,
  getCountryName,
} from '@/helpers/country.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { normalizeStateForCountry } from '@/helpers/state.helpers';
import { useMyAddressesQuery } from '@/hooks/useAddress.hooks';
import {
  useApplyCartCouponMutation,
  useCartQuery,
  useClearCartMutation,
  useRemoveCartCouponMutation,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from '@/hooks/useCart.hooks';
import {
  useInitiatePaymentMutation,
  usePlaceOrderMutation,
  useVerifyPaymentMutation,
} from '@/hooks/useCheckout.hooks';
import { useLazyLocationLookupQuery } from '@/hooks/useLocation.hooks';
import { usePaymentBankDetailsQuery, usePaymentGatewaysQuery } from '@/hooks/usePayment.hooks';
import { useQuoteCartMutation } from '@/store/api/cartApi';
import { useGetSiteSettingsQuery } from '@/store/api/settingsApi';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { selectCurrency } from '@/store/slices/currencySlice';
import type { AuthUser } from '@/types/auth.types';
import type { CartItem } from '@/types/cart.types';
import type { PlaceOrderAddress } from '@/types/order.types';
import {
  type InitiatePaymentResponse,
  type PaymentBankDetailType,
  type PaymentBankDetails,
  type PaymentGateway,
  isSupportedPaymentGateway,
} from '@/types/payment.types';
import type { CartQuote, CartQuotePayload } from '@/types/quote.types';
import { getAuthPath } from '@/helpers/auth.helpers';

/** Inline address accepted by POST /cart/quote. */
type QuoteAddressInput = NonNullable<CartQuotePayload['shippingAddress']>;

const FALLBACK_IMAGE = productPlaceholderImage;
const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SERVICE_HIGHLIGHTS = [
  {
    icon: Truck,
    title: 'Fast Delivery',
  },
  {
    icon: CreditCard,
    title: 'Safe Payment',
  },
  {
    icon: RotateCcw,
    title: 'Warranty as per company policy',
  },
  {
    icon: ShieldCheck,
    title: '100% Authentic Products',
  },
];

const PAYMENT_METHOD_LABELS: Record<PaymentGateway, string> = {
  cod: 'Cash on Delivery',
  razorpay: 'Razorpay',
  bacs: 'Direct Bank Transfer',
  paytm: 'Paytm',
  payuindia: 'PayU India',
  phonepe: 'PhonePe',
  cashfree: 'Cashfree (UPI, Cards, Netbanking)',
};

const DIRECT_VERIFY_GATEWAYS: PaymentGateway[] = ['bacs'];

const getOrderThankYouPath = (orderId: number): string =>
  `/profile?tab=orders&orderId=${encodeURIComponent(String(orderId))}&thankYou=1`;

type CheckoutAddressMode = 'saved' | 'manual';
type CodTokenPaymentChoice = 'online' | 'offline';

type CheckoutAddressDraft = {
  firstName: string;
  lastName: string;
  company: string;
  address1: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  countryCode: string;
  phone: string;
  email: string;
};

type CheckoutSelectOption = {
  label: string;
  value: string;
};

type PaymentMethodOption = CheckoutSelectOption & {
  disabled?: boolean;
  disabledReason?: string;
};

type CheckoutAddressFieldName =
  | 'firstName'
  | 'phone'
  | 'address1'
  | 'city'
  | 'state'
  | 'postcode'
  | 'country'
  | 'email';

type CheckoutAddressFieldErrors = Partial<Record<CheckoutAddressFieldName, string>>;

const formatCurrency = (value: number, currency: string = 'INR'): string => {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `Rs ${INR_FORMATTER.format(value)}`;
  }
};

const toPriceNumber = (value: string | null | undefined): number | null => {
  if (value == null) {
    return null;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getItemImageUrl = (item: CartItem): string => {
  return item.variation?.imageUrl ?? item.product.primaryImage?.url ?? FALLBACK_IMAGE;
};

const getItemUnitPrice = (item: CartItem): number | null => toPriceNumber(item.price);

const getCartItemPriceBreakdown = (item: CartItem) => {
  const source = item.variation ?? item.product;
  const unitPrice = getItemUnitPrice(item);
  const mrp = toPriceNumber(source.regularPrice ?? source.price ?? null);
  const basePrice = toPriceNumber(source.price ?? null) ?? unitPrice;
  const salePrice = source.onSale ? toPriceNumber(source.salePrice ?? null) : null;
  const isOnSale = Boolean(source.onSale && salePrice !== null);
  const activePrice = isOnSale ? salePrice : basePrice;
  const discountPercent =
    mrp !== null && activePrice !== null && mrp > activePrice
      ? Math.round(((mrp - activePrice) / mrp) * 100)
      : null;
  return {
    mrp,
    price: basePrice,
    salePrice,
    activePrice,
    isOnSale,
    discountPercent,
  };
};
const getItemTaxAmount = (item: CartItem): number | null => {
  const unitPrice = getItemUnitPrice(item);
  const gstRate = toPriceNumber(item.gstRate);

  if (unitPrice === null || gstRate === null) {
    return null;
  }

  const inclusiveAmount = unitPrice * item.quantity;
  return inclusiveAmount - inclusiveAmount / (1 + gstRate / 100);
};

const roundToCurrency = (value: number): number => {
  return Math.round(value * 100) / 100;
};

const formatTaxSlab = (value: string | null | undefined): string => {
  const parsed = toPriceNumber(value);
  return parsed !== null ? `${parsed.toFixed(2)}%` : '-';
};

const getCartItemStockLimit = (item: CartItem): number | null => {
  const stockSource = item.variation ?? item.product;
  if (stockSource.stockStatus === 'outofstock') {
    return 0;
  }
  if (!stockSource.manageStock) {
    return null;
  }
  if (stockSource.stockQuantity === null) {
    return null;
  }
  return Math.max(0, stockSource.stockQuantity);
};

const parseCartQuantityInput = (value: string, item: CartItem): number => {
  const trimmed = value.trim();
  const parsed = Number(trimmed);
  if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) {
    return 1;
  }

  const stockLimit = getCartItemStockLimit(item);
  if (stockLimit === 0) {
    return 0;
  }
  const maxAllowed = stockLimit !== null ? Math.min(100, stockLimit) : 100;
  return Math.max(1, Math.min(maxAllowed, Math.floor(parsed)));
};

const getCartQuantityLimitMessage = (value: string, item: CartItem): string | null => {
  const trimmed = value.trim();
  const parsed = Number(trimmed);

  if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  const stockLimit = getCartItemStockLimit(item);
  if (stockLimit === 0) {
    return 'Item is out of stock';
  }
  const maxAllowed = stockLimit !== null ? Math.min(100, stockLimit) : 100;

  if (parsed > maxAllowed) {
    return `Only ${maxAllowed} item(s) available in stock`;
  }

  return null;
};

const buildFullPhoneNumber = (countryCode: string, phoneNumber: string): string => {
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

const splitFullPhoneNumber = (
  fullPhoneNumber: string,
  dialCode?: string
): Pick<CheckoutAddressDraft, 'countryCode' | 'phone'> => {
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
    phone: normalizedNationalPhoneNumber,
  };
};

const getShippingCartSignature = (items: CartItem[], subtotal?: string, total?: string): string => {
  return JSON.stringify({
    subtotal: subtotal ?? '',
    total: total ?? '',
    items: items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      productId: item.product.id,
      variationId: item.variation?.id ?? null,
    })),
  });
};

const getPaymentMethodLabel = (gateway: PaymentGateway): string => {
  return PAYMENT_METHOD_LABELS[gateway] ?? gateway;
};

const isInternationalPaymentBankDetails = (
  details: PaymentBankDetails | null | undefined
): details is Extract<PaymentBankDetails, { swiftCode: string }> => {
  return Boolean(details && 'swiftCode' in details);
};

const isDomesticPaymentBankDetails = (
  details: PaymentBankDetails | null | undefined
): details is Extract<PaymentBankDetails, { qrCode?: string | null }> => {
  return Boolean(details && 'qrCode' in details);
};

const getCheckoutString = (
  checkoutData: Record<string, unknown>,
  key: string
): string | undefined => {
  const value = checkoutData[key];
  return typeof value === 'string' && value ? value : undefined;
};

const getCheckoutNumber = (
  checkoutData: Record<string, unknown>,
  key: string
): number | undefined => {
  const value = checkoutData[key];

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
};

type RazorpayCheckoutResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name?: string;
  email?: string;
  contact?: string;
  handler: (response: RazorpayCheckoutResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
};

type PaytmCheckoutConfig = {
  root: string;
  flow: 'DEFAULT';
  data: {
    orderId: string;
    token: string;
    tokenType: 'TXN_TOKEN';
    amount: string;
  };
  merchant: {
    mid: string;
    redirect: boolean;
  };
  handler?: {
    notifyMerchant?: (eventName: string, data: unknown) => void;
  };
};

type PaytmCheckoutJs = {
  init: (config: PaytmCheckoutConfig) => Promise<void>;
  invoke: () => void;
};

type PaytmWindow = {
  CheckoutJS?: PaytmCheckoutJs;
};

const createInitialCheckoutAddress = (user: AuthUser | null): CheckoutAddressDraft => {
  return {
    firstName: user?.firstName?.trim() ?? '',
    lastName: user?.lastName?.trim() ?? '',
    company: '',
    address1: '',
    city: '',
    state: '',
    postcode: '',
    country: 'India',
    countryCode: user?.countryCode?.trim() ?? '+91',
    phone: user?.phoneNumber != null ? String(user.phoneNumber).trim() : '',
    email: normalizeEmail(user?.email),
  };
};

const getCheckoutCountryCode = (country: string): string | undefined => {
  const normalizedCountry = country.trim();

  if (!normalizedCountry) {
    return undefined;
  }

  return getCountryIso2(normalizedCountry) ?? normalizedCountry.toUpperCase();
};

const toCheckoutAddressPayload = (draft: CheckoutAddressDraft): PlaceOrderAddress => {
  const payload: PlaceOrderAddress = {
    address1: draft.address1.trim(),
    city: draft.city.trim(),
    firstName: draft.firstName.trim() || undefined,
    lastName: draft.lastName.trim() || undefined,
    company: draft.company.trim() || undefined,
    state: normalizeStateForCountry(draft.state, draft.country),
    postcode: draft.postcode.trim() || undefined,
    country: getCheckoutCountryCode(draft.country),
    countryCode: draft.countryCode.trim() || undefined,
    phone: draft.phone.trim() || undefined,
    email: normalizeEmail(draft.email) || undefined,
  };

  return payload;
};

const validateCheckoutAddress = (
  draft: CheckoutAddressDraft,
  label: string
): CheckoutAddressFieldErrors => {
  const nextErrors: CheckoutAddressFieldErrors = {};
  const phoneValue = buildFullPhoneNumber(draft.countryCode, draft.phone);
  const normalizedEmail = normalizeEmail(draft.email);

  if (!draft.firstName.trim()) {
    nextErrors.firstName = `${label} first name is required.`;
  }

  if (!draft.phone.trim()) {
    nextErrors.phone = `${label} phone number is required.`;
  } else {
    const phoneError = getFullPhoneNumberError(phoneValue, `${label} phone number`);
    if (phoneError) {
      nextErrors.phone = phoneError;
    }
  }

  if (!draft.address1.trim()) {
    nextErrors.address1 = `${label} address line 1 is required.`;
  }

  if (!draft.city.trim()) {
    nextErrors.city = `${label} city is required.`;
  }

  if (!draft.state.trim()) {
    nextErrors.state = `${label} state is required.`;
  }

  if (!draft.postcode.trim()) {
    nextErrors.postcode = `${label} postal code is required.`;
  }

  if (!draft.country.trim()) {
    nextErrors.country = `${label} country is required.`;
  }

  if (!normalizedEmail) {
    nextErrors.email = `${label} email is required.`;
  } else if (!EMAIL_REGEX.test(normalizedEmail)) {
    nextErrors.email = `${label} email address is invalid.`;
  }

  return nextErrors;
};

const focusCheckoutField = (
  fieldErrors: CheckoutAddressFieldErrors,
  refs: Partial<Record<CheckoutAddressFieldName, HTMLElement | null>>
) => {
  const fieldOrder: CheckoutAddressFieldName[] = [
    'firstName',
    'phone',
    'address1',
    'city',
    'state',
    'postcode',
    'country',
    'email',
  ];

  const firstInvalidField = fieldOrder.find((field) => fieldErrors[field]);
  if (!firstInvalidField) {
    return;
  }

  window.requestAnimationFrame(() => {
    const target = refs[firstInvalidField];
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if ('focus' in (target ?? {})) {
      (target as HTMLElement & { focus?: () => void }).focus?.();
    }
  });
};

const CheckoutSelect = ({
  disabled = false,
  onChange,
  options,
  placeholder,
  value,
}: {
  disabled?: boolean;
  onChange: (value: string) => void;
  options: CheckoutSelectOption[];
  placeholder: string;
  value?: string;
}) => {
  const resolvedValue =
    value && options.some((option) => option.value === value) ? value : undefined;

  return (
    <Select value={resolvedValue} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-full rounded-lg border border-[#d7dfed] bg-white px-3 py-2.5 text-sm text-[#324a6f] transition outline-none focus:border-[#2a66a0] disabled:cursor-not-allowed disabled:bg-[#f5f7fb] disabled:text-[#7e8ea5]">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
    Paytm?: PaytmWindow;
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget: '_modal' | '_self' }) => Promise<{
        error?: { message?: string };
        redirect?: boolean;
        paymentDetails?: unknown;
      }>;
    };
  }
}

const CASHFREE_SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';

const Cart = () => {
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  // Reactive display currency. Drives both the cart query cache key and the quote.
  const activeCurrency = useAppSelector(selectCurrency);
  const [paymentMethod, setPaymentMethod] = useState<PaymentGateway>('bacs');
  const isPaymentMethodAutoSelectedRef = useRef(false);
  // One cart fetch. The old second fetch (always paymentMethod='cod') existed only to
  // read COD figures for the summary; those now come from the quote, and every cart
  // fetch triggers a server-side coupon recalculation, so the duplicate was also a write.
  const cartQuery = useCartQuery(Boolean(user), paymentMethod);
  const addressesQuery = useMyAddressesQuery(Boolean(user));
  const paymentGatewaysQuery = usePaymentGatewaysQuery(Boolean(user));
  const siteSettingsQuery = useGetSiteSettingsQuery();
  const [quoteCart] = useQuoteCartMutation();
  const [lookupLocation] = useLazyLocationLookupQuery();
  const applyCartCouponMutation = useApplyCartCouponMutation();
  const updateCartItemMutation = useUpdateCartItemMutation();
  const removeCartItemMutation = useRemoveCartItemMutation();
  const removeCartCouponMutation = useRemoveCartCouponMutation();
  const clearCartMutation = useClearCartMutation();
  const placeOrderMutation = usePlaceOrderMutation();
  const initiatePaymentMutation = useInitiatePaymentMutation();
  const verifyPaymentMutation = useVerifyPaymentMutation();
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);
  const [quantityInputs, setQuantityInputs] = useState<Record<number, string>>({});
  const [quantityInputErrors, setQuantityInputErrors] = useState<Record<number, string>>({});
  const activeQuantityInputItemIdRef = useRef<number | null>(null);
  const quantityDebounceTimersRef = useRef<Record<number, ReturnType<typeof setTimeout> | null>>(
    {}
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);
  const [latestCodTokenAmount, setLatestCodTokenAmount] = useState<{
    amount: number;
    currency: string;
  } | null>(null);
  // The authoritative price breakdown from POST /cart/quote. Every figure in the order
  // summary comes from here; this page performs no pricing arithmetic of its own.
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [selectedShippingOptionId, setSelectedShippingOptionId] = useState<string>('');
  const [codTokenPaymentChoice, setCodTokenPaymentChoice] =
    useState<CodTokenPaymentChoice>('online');
  const [codTokenGateway, setCodTokenGateway] = useState<PaymentGateway>('razorpay');
  const [addressMode, setAddressMode] = useState<CheckoutAddressMode>('saved');
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [shippingAddress, setShippingAddress] = useState<CheckoutAddressDraft>(() =>
    createInitialCheckoutAddress(user)
  );
  const [billingAddress, setBillingAddress] = useState<CheckoutAddressDraft>(() =>
    createInitialCheckoutAddress(user)
  );
  const [shippingAddressErrors, setShippingAddressErrors] = useState<CheckoutAddressFieldErrors>(
    {}
  );
  const [billingAddressErrors, setBillingAddressErrors] = useState<CheckoutAddressFieldErrors>({});
  const [billingSameAsShipping, setBillingSameAsShipping] = useState(true);
  const [checkoutProcessing, setCheckoutProcessing] = useState(false);
  const [orderNote, setOrderNote] = useState<string>('');
  const [couponCode, setCouponCode] = useState<string>('');
  const [couponNotice, setCouponNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [selectedCartItemIds, setSelectedCartItemIds] = useState<number[] | null>(null);
  const [recentOrderContext, setRecentOrderContext] = useState<{
    id: number;
    orderNumber: string;
    paymentLabel: string;
  } | null>(null);
  const [addressLookupLoading, setAddressLookupLoading] = useState<'shipping' | 'billing' | null>(
    null
  );
  const [isAddressDrawerOpen, setIsAddressDrawerOpen] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState<UserAddress | null>(null);
  const [isGstBreakdownOpen, setIsGstBreakdownOpen] = useState(false);
  const postalLookupDebounceRef = useRef<Record<'shipping' | 'billing', number | null>>({
    shipping: null,
    billing: null,
  });
  const checkoutFieldRefs = useRef<
    Record<'shipping' | 'billing', Partial<Record<CheckoutAddressFieldName, HTMLElement | null>>>
  >({
    shipping: {},
    billing: {},
  });
  const cart = cartQuery.data;
  const deferredShippingCountry = useDeferredValue(shippingAddress.country);
  const deferredShippingState = useDeferredValue(shippingAddress.state);
  const paymentMethodOptions = useMemo<CheckoutSelectOption[]>(() => {
    return [...(paymentGatewaysQuery.data ?? [])]
      .filter(
        (gatewayConfig) =>
          gatewayConfig.isEnabled && isSupportedPaymentGateway(gatewayConfig.gateway)
      )
      .sort(
        (left, right) =>
          left.sortOrder - right.sortOrder || left.gateway.localeCompare(right.gateway)
      )
      .map((gateway) => ({
        value: gateway.gateway as PaymentGateway,
        label: PAYMENT_METHOD_LABELS[gateway.gateway as PaymentGateway],
      }));
  }, [paymentGatewaysQuery.data]);
  const paymentGatewaysErrorMessage = paymentGatewaysQuery.error
    ? handleApiError(paymentGatewaysQuery.error).message
    : null;
  const allCartItemIds = useMemo(() => cart?.items?.map((item) => item.id) ?? [], [cart?.items]);
  const effectiveSelectedCartItemIds = useMemo(
    () => selectedCartItemIds ?? allCartItemIds,
    [selectedCartItemIds, allCartItemIds]
  );
  const selectedCartItemIdSet = useMemo(
    () => new Set(effectiveSelectedCartItemIds),
    [effectiveSelectedCartItemIds]
  );
  const selectedCartItems = useMemo(
    () => (cart?.items ?? []).filter((item) => selectedCartItemIdSet.has(item.id)),
    [cart?.items, selectedCartItemIdSet]
  );
  const addresses = useMemo(() => addressesQuery.data ?? [], [addressesQuery.data]);
  const defaultAddressId = addressesQuery.data?.[0]?.id;
  const hasSavedAddresses = addresses.length > 0;
  const effectiveAddressMode: CheckoutAddressMode = hasSavedAddresses ? addressMode : 'manual';
  const effectiveBillingCountry = billingSameAsShipping
    ? shippingAddress.country
    : billingAddress.country;
  const paymentBankDetailsType = useMemo<PaymentBankDetailType>(() => {
    const country = getCheckoutCountryCode(effectiveBillingCountry);
    return country && country !== 'IN' ? 'international' : 'domestic';
  }, [effectiveBillingCountry]);
  const paymentBankDetailsQuery = usePaymentBankDetailsQuery(
    paymentBankDetailsType,
    Boolean(user) && paymentMethod === 'bacs'
  );
  const paymentBankDetailsErrorMessage = paymentBankDetailsQuery.error
    ? handleApiError(paymentBankDetailsQuery.error).message
    : null;
  const shippingFullPhoneNumber = buildFullPhoneNumber(
    shippingAddress.countryCode,
    shippingAddress.phone
  );
  const billingFullPhoneNumber = buildFullPhoneNumber(
    billingAddress.countryCode,
    billingAddress.phone
  );
  const hasSelectedCartItems = selectedCartItems.length > 0;
  const hasSelectedItemsOutOfStock = selectedCartItems.some(
    (item) => getCartItemStockLimit(item) === 0
  );
  /**
   * The address the quote is priced against. Unlike the old shipping-only payload this
   * carries the POSTCODE, because the server resolves shipping zones by postcode first -
   * omitting it quoted one zone and charged another.
   */
  const quoteAddress = useMemo<QuoteAddressInput | null>(() => {
    if (effectiveAddressMode === 'saved') {
      return null; // saved addresses are sent by id instead
    }
    const country = getCheckoutCountryCode(deferredShippingCountry);
    if (!country || !shippingAddress.address1.trim() || !shippingAddress.city.trim()) {
      return null;
    }
    return {
      address1: shippingAddress.address1.trim(),
      city: shippingAddress.city.trim(),
      country,
      ...(deferredShippingState.trim()
        ? { state: normalizeStateForCountry(deferredShippingState, deferredShippingCountry) }
        : {}),
      ...(shippingAddress.postcode.trim() ? { postcode: shippingAddress.postcode.trim() } : {}),
    };
  }, [
    deferredShippingCountry,
    deferredShippingState,
    effectiveAddressMode,
    shippingAddress.address1,
    shippingAddress.city,
    shippingAddress.postcode,
  ]);

  const savedAddressId =
    effectiveAddressMode === 'saved' && selectedAddressId ? Number(selectedAddressId) : null;

  /**
   * Drop the held shipping option whenever the destination changes.
   *
   * Option ids are scoped to a shipping zone, so carrying a selection from the previous
   * address into a new one asks the server to price an option that does not exist there.
   * Clearing it lets the next quote choose the cheapest valid option for the new zone.
   */
  const destinationKey = JSON.stringify({ savedAddressId, quoteAddress });
  const previousDestinationKeyRef = useRef(destinationKey);
  useEffect(() => {
    if (previousDestinationKeyRef.current !== destinationKey) {
      previousDestinationKeyRef.current = destinationKey;
      setSelectedShippingOptionId('');
    }
  }, [destinationKey]);

  /**
   * Everything that can move the price. Any change re-quotes.
   *
   * Note paymentMethod and the coupon are included: COD adds a surcharge, NEFT applies a
   * discount, and a coupon can cross the free-shipping threshold. The previous key
   * tracked only items and destination, so those three silently showed stale figures.
   */
  const quoteRequestKey = useMemo(() => {
    if (!hasSelectedCartItems || !cart) {
      return '';
    }
    return JSON.stringify({
      // The quote is denominated in the active currency, so switching currency must
      // re-quote. It is a mutation, so RTK Query tag invalidation cannot reach it -
      // without this the summary kept the old currency until a page refresh.
      currency: activeCurrency,
      items: effectiveSelectedCartItemIds,
      addressId: savedAddressId,
      address: quoteAddress,
      // We do not send shippingOptionId to the server on this page, so it should not
      // be part of the request cache key.
      // shippingOptionId: selectedShippingOptionId || null,
      paymentMethod,
      coupon: cart.coupon?.code ?? null,
      cart: getShippingCartSignature(selectedCartItems),
    });
  }, [
    activeCurrency,
    cart,
    effectiveSelectedCartItemIds,
    hasSelectedCartItems,
    paymentMethod,
    quoteAddress,
    savedAddressId,
    selectedCartItems,
  ]);
  const [shippingCalculationStatus, setShippingCalculationStatus] = useState<'idle' | 'loading'>(
    'idle'
  );
  const isCheckoutPending =
    checkoutProcessing ||
    placeOrderMutation.isPending ||
    initiatePaymentMutation.isPending ||
    verifyPaymentMutation.isPending;

  useEffect(() => {
    if (checkoutMessage || recentOrderContext) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [checkoutMessage, recentOrderContext]);

  useEffect(() => {
    if (!cart?.items) {
      setQuantityInputs({});
      return;
    }

    setQuantityInputs((previous) => {
      const next: Record<number, string> = {};
      const activeItemId = activeQuantityInputItemIdRef.current;

      cart.items.forEach((item) => {
        if (activeItemId === item.id && previous[item.id] !== undefined) {
          next[item.id] = previous[item.id];
          return;
        }

        next[item.id] = String(item.quantity);
      });

      for (const key of Object.keys(previous)) {
        const itemId = Number(key);
        if (!(itemId in next)) {
          const timer = quantityDebounceTimersRef.current[itemId];
          if (timer) {
            clearTimeout(timer);
          }
          delete quantityDebounceTimersRef.current[itemId];
        }
      }

      return next;
    });
  }, [cart]);

  useEffect(() => {
    if (!cart?.items?.length) {
      if (selectedCartItemIds !== null) {
        setSelectedCartItemIds(null);
      }
      return;
    }

    setSelectedCartItemIds((previous) => {
      if (previous === null) {
        return previous; // Do not initialize here, effectiveSelectedCartItemIds handles it
      }

      if (previous.length === 0) {
        return previous;
      }

      const availableItemIds = new Set(cart.items.map((item) => item.id));
      const preservedSelection = previous.filter((itemId) => availableItemIds.has(itemId));

      if (
        preservedSelection.length === previous.length &&
        preservedSelection.every((itemId, index) => itemId === previous[index])
      ) {
        return previous;
      }

      return preservedSelection;
    });
  }, [cart?.items, selectedCartItemIds]);

  useEffect(() => {
    return () => {
      Object.values(quantityDebounceTimersRef.current).forEach((timer) => {
        if (timer) {
          clearTimeout(timer);
        }
      });
      quantityDebounceTimersRef.current = {};
    };
  }, []);

  useEffect(() => {
    if (typeof defaultAddressId === 'undefined' || selectedAddressId) {
      return;
    }

    setSelectedAddressId(String(defaultAddressId));
  }, [defaultAddressId, selectedAddressId]);

  useEffect(() => {
    let isCurrent = true;

    if (!hasSelectedCartItems || !quoteRequestKey) {
      setQuote(null);
      setQuoteError(null);
      setShippingCalculationStatus('idle');
      return;
    }

    const runQuote = async () => {
      try {
        const result = await quoteCart({
          selectedCartItemIds: effectiveSelectedCartItemIds,
          ...(savedAddressId ? { addressId: savedAddressId } : {}),
          ...(quoteAddress ? { shippingAddress: quoteAddress } : {}),
          // We don't have a UI to select shipping options on this page, so we should not
          // send a locked-in shippingOptionId back to the quote. If we do, it prevents the
          // server from automatically switching to a newly unlocked Free Shipping option.
          // ...(selectedShippingOptionId
          //   ? { shippingOptionId: Number(selectedShippingOptionId) }
          //   : {}),
          ...(paymentMethod ? { paymentMethod } : {}),
        }).unwrap();

        // A newer request has already superseded this one - drop the stale answer
        // rather than letting it overwrite fresher figures.
        if (!isCurrent) {
          return;
        }

        setQuote(result);
        setQuoteError(null);
        setShippingCalculationStatus('idle');

        // Adopt whichever option the server actually priced, so the radio selection and
        // the quoted shipping cost can never drift apart.
        setSelectedShippingOptionId(
          result.selectedShippingOptionId === null ? '' : String(result.selectedShippingOptionId)
        );
      } catch (error) {
        if (!isCurrent) {
          return;
        }

        setQuote(null);
        setQuoteError(handleApiError(error).message);
        setShippingCalculationStatus('idle');
      }
    };

    setShippingCalculationStatus('loading');

    // Typed addresses change on every keystroke; debounce so we quote the finished
    // address rather than every intermediate one.
    if (effectiveAddressMode === 'manual') {
      const timeoutId = window.setTimeout(() => {
        void runQuote();
      }, 350);

      return () => {
        isCurrent = false;
        window.clearTimeout(timeoutId);
      };
    }

    void runQuote();

    return () => {
      isCurrent = false;
    };
    // quoteRequestKey encodes every pricing input; the rest are read-only helpers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteRequestKey, effectiveAddressMode, hasSelectedCartItems, quoteCart]);

  const updateShippingAddressField = (field: keyof CheckoutAddressDraft, value: string) => {
    setShippingAddress((current) => ({
      ...current,
      [field]: value,
    }));
    if (field in shippingAddressErrors) {
      setShippingAddressErrors((current) => ({ ...current, [field]: undefined }));
    }
    setActionError(null);
  };

  const updateShippingCountryField = (country: string) => {
    const nextCountry = country.trim();
    setShippingAddress((current) => ({
      ...current,
      country: nextCountry,
      countryCode: COUNTRY_DIAL_CODE_BY_NAME[nextCountry] ?? current.countryCode,
    }));
    setShippingAddressErrors((current) => ({
      ...current,
      country: undefined,
      state: undefined,
    }));
    setActionError(null);
  };

  const updateShippingPhoneField = (
    fullPhoneNumber: string,
    meta: { country?: { dialCode?: string; name?: string } }
  ) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);

    setShippingAddress((current) => ({
      ...current,
      ...nextPhoneState,
      country: meta.country?.name?.trim() || current.country,
    }));
    setShippingAddressErrors((current) => ({
      ...current,
      phone: undefined,
    }));
    setActionError(null);
  };

  const updateBillingAddressField = (field: keyof CheckoutAddressDraft, value: string) => {
    setBillingAddress((current) => ({
      ...current,
      [field]: value,
    }));
    if (field in billingAddressErrors) {
      setBillingAddressErrors((current) => ({ ...current, [field]: undefined }));
    }
    setActionError(null);
  };

  const updateBillingCountryField = (country: string) => {
    const nextCountry = country.trim();
    setBillingAddress((current) => ({
      ...current,
      country: nextCountry,
      countryCode: COUNTRY_DIAL_CODE_BY_NAME[nextCountry] ?? current.countryCode,
    }));
    setBillingAddressErrors((current) => ({
      ...current,
      country: undefined,
      state: undefined,
    }));
    setActionError(null);
  };

  const updateBillingPhoneField = (
    fullPhoneNumber: string,
    meta: { country?: { dialCode?: string; name?: string } }
  ) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);

    setBillingAddress((current) => ({
      ...current,
      ...nextPhoneState,
      country: meta.country?.name?.trim() || current.country,
    }));
    setBillingAddressErrors((current) => ({
      ...current,
      phone: undefined,
    }));
    setActionError(null);
  };

  const setCheckoutFieldRef =
    (section: 'shipping' | 'billing', field: CheckoutAddressFieldName) =>
    (element: HTMLElement | null) => {
      checkoutFieldRefs.current[section][field] = element;
    };

  const lookupCheckoutAddress = async (
    addressType: 'shipping' | 'billing',
    draft: CheckoutAddressDraft
  ): Promise<CheckoutAddressDraft | null> => {
    const postalCode = draft.postcode.trim().toUpperCase();
    if (!postalCode) {
      return null;
    }

    const selectedCountryCode = getCountryIso2(draft.country);
    setAddressLookupLoading(addressType);

    try {
      const location = await lookupLocation({
        postalCode,
        ...(selectedCountryCode ? { countryCode: selectedCountryCode } : {}),
      }).unwrap();

      const resolvedCountry =
        getCountryName(location.countryCode) ?? getCountryName(location.country) ?? draft.country;

      const applyLookupResult = (current: CheckoutAddressDraft): CheckoutAddressDraft => ({
        ...current,
        postcode: postalCode,
        city: location.city?.trim() || current.city,
        state: location.state?.trim() || current.state,
        country: resolvedCountry || current.country,
        countryCode:
          COUNTRY_DIAL_CODE_BY_NAME[(resolvedCountry || current.country).trim()] ??
          current.countryCode,
      });

      if (addressType === 'shipping') {
        setShippingAddress(applyLookupResult);
        setShippingAddressErrors((current) => ({
          ...current,
          postcode: undefined,
          city: undefined,
          state: undefined,
          country: undefined,
        }));
      } else {
        setBillingAddress(applyLookupResult);
        setBillingAddressErrors((current) => ({
          ...current,
          postcode: undefined,
          city: undefined,
          state: undefined,
          country: undefined,
        }));
      }
      return applyLookupResult(draft);
    } catch {
      // Keep checkout manual and non-blocking when postal lookup fails.
      return null;
    } finally {
      setAddressLookupLoading((current) => (current === addressType ? null : current));
    }
  };

  const clearPostalLookupDebounce = (addressType: 'shipping' | 'billing') => {
    const timeoutId = postalLookupDebounceRef.current[addressType];
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      postalLookupDebounceRef.current[addressType] = null;
    }
  };

  const queuePostalLookup = (
    addressType: 'shipping' | 'billing',
    draft: CheckoutAddressDraft,
    immediate: boolean = false
  ) => {
    const normalizedPostalCode = draft.postcode.trim().toUpperCase();

    if (normalizedPostalCode.length < 3) {
      clearPostalLookupDebounce(addressType);
      return;
    }

    clearPostalLookupDebounce(addressType);

    const runLookup = () => {
      void lookupCheckoutAddress(addressType, {
        ...draft,
        postcode: normalizedPostalCode,
      });
    };

    if (immediate) {
      runLookup();
      return;
    }

    postalLookupDebounceRef.current[addressType] = window.setTimeout(runLookup, 450);
  };

  useEffect(() => {
    return () => {
      clearPostalLookupDebounce('shipping');
      clearPostalLookupDebounce('billing');
    };
  }, []);

  // Shipping options come from the quote, so the prices shown are the ones the order
  // will use - the same zone, the same rate card, the same postcode.
  const shippingOptions = quote?.shippingOptions ?? [];
  const selectedShippingOption =
    shippingOptions.find((option) => String(option.optionId) === selectedShippingOptionId) ?? null;
  const areAllCartItemsSelected =
    allCartItemIds.length > 0 &&
    allCartItemIds.every((itemId) => selectedCartItemIdSet.has(itemId));
  const provisionalCartCurrency = quote?.currency || cart?.currency || 'INR';
  const codMinimumAmount = toPriceNumber(siteSettingsQuery.data?.codMinimumAmount) ?? 0;
  const bacsDiscountPercentage = toPriceNumber(siteSettingsQuery.data?.bacsDiscountPercentage) ?? 0;
  // Server-quoted order total, used to gate payment methods (e.g. the COD floor).
  // The server enforces the same rule again at checkout, so this is presentation only.
  const provisionalOrderTotal = toPriceNumber(quote?.total) ?? 0;
  const paymentMethodDisplayOptions = useMemo<PaymentMethodOption[]>(
    () =>
      paymentMethodOptions.map((method) => {
        if (
          method.value === 'cod' &&
          codMinimumAmount > 0 &&
          provisionalOrderTotal < codMinimumAmount
        ) {
          return {
            ...method,
            disabled: true,
            disabledReason: `Available for orders of ${formatCurrency(codMinimumAmount, provisionalCartCurrency)} and above`,
          };
        }

        return method;
      }),
    [codMinimumAmount, paymentMethodOptions, provisionalCartCurrency, provisionalOrderTotal]
  );
  const enabledPaymentMethodOptions = useMemo(
    () => paymentMethodDisplayOptions.filter((method) => !method.disabled),
    [paymentMethodDisplayOptions]
  );
  const hasAvailablePaymentMethod = enabledPaymentMethodOptions.length > 0;
  const hasSelectedPaymentMethod = enabledPaymentMethodOptions.some(
    (method) => method.value === paymentMethod
  );
  const paymentMethodsAreLoading =
    (paymentGatewaysQuery.isLoading && !paymentGatewaysQuery.data) ||
    (siteSettingsQuery.isLoading && !siteSettingsQuery.data);
  const codTokenGatewayOptions = useMemo(
    () =>
      enabledPaymentMethodOptions.filter(
        (method) => method.value !== 'cod' && method.value !== 'bacs'
      ),
    [enabledPaymentMethodOptions]
  );

  useEffect(() => {
    if (!codTokenGatewayOptions.length) {
      return;
    }

    if (!codTokenGatewayOptions.some((method) => method.value === codTokenGateway)) {
      setCodTokenGateway(codTokenGatewayOptions[0].value as PaymentGateway);
    }
  }, [codTokenGateway, codTokenGatewayOptions]);

  useEffect(() => {
    if (!enabledPaymentMethodOptions.length) {
      return;
    }

    if (!isPaymentMethodAutoSelectedRef.current) {
      const firstNonBacs = enabledPaymentMethodOptions.find((method) => method.value !== 'bacs');
      const defaultMethod = firstNonBacs ?? enabledPaymentMethodOptions[0];
      if (defaultMethod) {
        setPaymentMethod(defaultMethod.value as PaymentGateway);
        isPaymentMethodAutoSelectedRef.current = true;
      }
    } else {
      if (!enabledPaymentMethodOptions.some((method) => method.value === paymentMethod)) {
        const firstNonBacs = enabledPaymentMethodOptions.find((method) => method.value !== 'bacs');
        setPaymentMethod(
          (firstNonBacs?.value ?? enabledPaymentMethodOptions[0].value) as PaymentGateway
        );
      }
    }
  }, [enabledPaymentMethodOptions, paymentMethod]);

  const loadRazorpayScript = async (): Promise<boolean> => {
    if (typeof window === 'undefined') {
      return false;
    }

    if (window.Razorpay) {
      return true;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      return new Promise((resolve) => {
        existingScript.addEventListener('load', () => resolve(Boolean(window.Razorpay)), {
          once: true,
        });
        existingScript.addEventListener('error', () => resolve(false), { once: true });
      });
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const loadCashfreeScript = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (window.Cashfree) return true;

    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${CASHFREE_SDK_URL}"]`);
    if (existingScript) {
      return new Promise((resolve) => {
        existingScript.addEventListener('load', () => resolve(Boolean(window.Cashfree)), { once: true });
        existingScript.addEventListener('error', () => resolve(false), { once: true });
      });
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = CASHFREE_SDK_URL;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Cashfree));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCashfreePayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const loaded = await loadCashfreeScript();
    if (!loaded || !window.Cashfree) {
      throw new Error('Unable to load Cashfree checkout. Please try again.');
    }

    const paymentSessionId = getCheckoutString(paymentResponse.checkoutData, 'paymentSessionId');
    const cfOrderId = getCheckoutString(paymentResponse.checkoutData, 'orderId');
    const mode = getCheckoutString(paymentResponse.checkoutData, 'mode') === 'production' ? 'production' : 'sandbox';

    if (!paymentSessionId || !cfOrderId) {
      throw new Error('Cashfree checkout data is incomplete.');
    }

    const result = await window.Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: '_modal' });
    if (result.error) {
      throw new Error(result.error.message || 'Payment was cancelled.');
    }

    try {
      await verifyPaymentMutation.mutateAsync({ gateway: 'cashfree', payload: { order_id: cfOrderId } });
    } catch (error) {
      // 409: Cashfree hasn't settled it yet (e.g. UPI still processing). The webhook will
      // confirm it shortly, so don't show the buyer a failure.
      if ((error as { status?: number })?.status === 409) {
        setCheckoutMessage(`Order ${orderNumber} placed. Your payment is processing and will be confirmed shortly.`);
        return;
      }
      throw error;
    }

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const loadPaytmScript = async (mid: string): Promise<boolean> => {
    if (typeof window === 'undefined') {
      return false;
    }

    if (window.Paytm?.CheckoutJS) {
      return true;
    }

    const scriptCandidates = [
      `https://securegw.paytm.in/merchantpgpui/checkoutjs/merchants/${mid}.js`,
      `https://securegw-stage.paytm.in/merchantpgpui/checkoutjs/merchants/${mid}.js`,
    ];

    const appendScript = (src: string): Promise<boolean> =>
      new Promise((resolve) => {
        const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
        if (existingScript) {
          existingScript.addEventListener(
            'load',
            () => resolve(Boolean(window.Paytm?.CheckoutJS)),
            {
              once: true,
            }
          );
          existingScript.addEventListener('error', () => resolve(false), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve(Boolean(window.Paytm?.CheckoutJS));
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });

    for (const scriptSrc of scriptCandidates) {
      const loaded = await appendScript(scriptSrc);
      if (loaded) {
        return true;
      }
    }

    return false;
  };

  const openPayUForm = (checkoutData: Record<string, unknown>): boolean => {
    const action = getCheckoutString(checkoutData, 'action');
    if (!action) {
      return false;
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = action;
    form.target = '_blank';
    form.style.display = 'none';

    Object.entries(checkoutData).forEach(([key, value]) => {
      if (key === 'action' || value === null || typeof value === 'undefined') {
        return;
      }

      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = String(value);
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
    return true;
  };

  const handleRazorpayPayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Unable to load Razorpay checkout. Please try again.');
    }

    const key = getCheckoutString(paymentResponse.checkoutData, 'key');
    const amount = getCheckoutNumber(paymentResponse.checkoutData, 'amount');
    const currency = getCheckoutString(paymentResponse.checkoutData, 'currency');
    const gatewayOrderId = getCheckoutString(paymentResponse.checkoutData, 'order_id');

    if (!key || !amount || !currency || !gatewayOrderId) {
      throw new Error('Razorpay checkout data is incomplete.');
    }

    await new Promise<void>((resolve, reject) => {
      const instance = new window.Razorpay!({
        key,
        amount,
        currency,
        order_id: gatewayOrderId,
        name: getCheckoutString(paymentResponse.checkoutData, 'name') ?? 'Etasi',
        email: getCheckoutString(paymentResponse.checkoutData, 'email'),
        contact: getCheckoutString(paymentResponse.checkoutData, 'contact'),
        handler: (response) => {
          void verifyPaymentMutation
            .mutateAsync({
              gateway: 'razorpay',
              payload: response,
            })
            .then(() => resolve())
            .catch((error: unknown) => reject(error));
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment was cancelled.'));
          },
        },
      });

      instance.open();
    });

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const handlePaytmPayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const mid = getCheckoutString(paymentResponse.checkoutData, 'mid');
    const gatewayOrderId = getCheckoutString(paymentResponse.checkoutData, 'orderId');
    const txnToken = getCheckoutString(paymentResponse.checkoutData, 'txnToken');
    const amount = getCheckoutString(paymentResponse.checkoutData, 'amount');

    if (!mid || !gatewayOrderId || !txnToken || !amount) {
      throw new Error('Paytm checkout data is incomplete.');
    }

    const loaded = await loadPaytmScript(mid);
    if (!loaded || !window.Paytm?.CheckoutJS) {
      throw new Error('Unable to load Paytm checkout.');
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let timeoutId = 0;

      const settle = (callback: () => void) => {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timeoutId);
        callback();
      };

      timeoutId = window.setTimeout(() => {
        settle(() => {
          reject(new Error('Paytm checkout timed out. Please verify payment status.'));
        });
      }, 180000);

      const verify = () => {
        void verifyPaymentMutation
          .mutateAsync({
            gateway: 'paytm',
            payload: { ORDERID: gatewayOrderId },
          })
          .then((verification) => {
            if (!verification.success) {
              settle(() => {
                reject(new Error('Paytm payment was not verified. Please try again.'));
              });
              return;
            }

            settle(() => resolve());
          })
          .catch((error: unknown) => {
            settle(() => reject(error));
          });
      };

      const config: PaytmCheckoutConfig = {
        root: '',
        flow: 'DEFAULT',
        data: {
          orderId: gatewayOrderId,
          token: txnToken,
          tokenType: 'TXN_TOKEN',
          amount,
        },
        merchant: {
          mid,
          redirect: false,
        },
        handler: {
          notifyMerchant: (eventName) => {
            if (eventName === 'APP_CLOSED' || eventName === 'PAYMENT_SUCCESS') {
              verify();
            }
          },
        },
      };

      void window
        .Paytm!.CheckoutJS!.init(config)
        .then(() => {
          window.Paytm!.CheckoutJS!.invoke();
        })
        .catch((error: unknown) => {
          settle(() => reject(error));
        });
    });

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const handlePhonePePayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'payment'
  ): Promise<void> => {
    const redirectUrl = getCheckoutString(paymentResponse.checkoutData, 'redirectUrl');
    const merchantOrderId = getCheckoutString(paymentResponse.checkoutData, 'merchantOrderId');

    if (!redirectUrl || !merchantOrderId) {
      throw new Error('PhonePe checkout data is incomplete.');
    }

    setCheckoutMessage(
      `Order ${orderNumber} created. Redirecting to PhonePe to complete the ${paymentDescriptor}.`
    );
    window.location.assign(redirectUrl);
  };

  const handleProceedToCheckout = async () => {
    setActionError(null);
    setCheckoutMessage(null);
    setLatestCodTokenAmount(null);

    let createdOrderId: number | null = null;

    if (paymentMethodsAreLoading) {
      setActionError('Available payment methods are still loading. Please wait a moment.');
      return;
    }

    if (paymentGatewaysErrorMessage) {
      setActionError('Unable to load available payment methods right now. Please retry.');
      return;
    }

    if (!hasAvailablePaymentMethod) {
      setActionError('No payment methods are available right now. Please try again later.');
      return;
    }

    if (!hasSelectedCartItems) {
      setActionError('Select at least one cart item to proceed to checkout.');
      return;
    }

    if (effectiveSelectedCartItemIds.length !== selectedCartItems.length) {
      setActionError('Selected cart items changed. Please review your cart and try again.');
      return;
    }

    if (!hasSelectedPaymentMethod) {
      setActionError('Please select an available payment method before checkout.');
      return;
    }

    if (
      paymentMethod === 'cod' &&
      codMinimumAmount > 0 &&
      provisionalOrderTotal < codMinimumAmount
    ) {
      setActionError(
        `Cash on Delivery is available only for orders of ${formatCurrency(codMinimumAmount, provisionalCartCurrency)} and above.`
      );
      return;
    }

    if (!selectedShippingOption) {
      setActionError('Select a valid shipping method for this address before checkout.');
      return;
    }

    let checkoutPayload: {
      paymentMethod: PaymentGateway;
      customerNote?: string;
      addressId?: number;
      shippingAddress?: PlaceOrderAddress;
      billingAddress?: PlaceOrderAddress;
      shippingOptionId?: number;
      couponCode?: string;
      expectedTotal?: number;
      codTokenPayment?: CodTokenPaymentChoice;
      selectedCartItemIds: number[];
    } | null = null;

    if (effectiveAddressMode === 'saved') {
      if (!selectedAddressId) {
        setActionError('Select a delivery address before checkout.');
        return;
      }

      const numericAddressId = Number(selectedAddressId);
      if (!Number.isInteger(numericAddressId) || numericAddressId <= 0) {
        setActionError('Selected delivery address is invalid.');
        return;
      }

      checkoutPayload = {
        paymentMethod,
        addressId: numericAddressId,
        shippingOptionId: selectedShippingOption.optionId,
        selectedCartItemIds: effectiveSelectedCartItemIds,
        ...(paymentMethod === 'cod' ? { codTokenPayment: codTokenPaymentChoice } : {}),
        ...(orderNote.trim() ? { customerNote: orderNote.trim() } : {}),
        ...(cartQuery.data?.coupon?.code ? { couponCode: cartQuery.data.coupon.code } : {}),
        // The figure the buyer was shown. placeOrder aborts if its own total differs.
        ...(quote ? { expectedTotal: Number(quote.expectedTotal) } : {}),
      };
    } else {
      let shippingDraftForValidation = shippingAddress;
      if (shippingAddress.postcode.trim()) {
        const resolvedShippingAddress = await lookupCheckoutAddress('shipping', shippingAddress);
        if (resolvedShippingAddress) {
          shippingDraftForValidation = resolvedShippingAddress;
          setShippingAddress(resolvedShippingAddress);
        }
      }

      const shippingValidationErrors = validateCheckoutAddress(
        shippingDraftForValidation,
        'Shipping'
      );
      setShippingAddressErrors(shippingValidationErrors);
      if (Object.keys(shippingValidationErrors).length > 0) {
        focusCheckoutField(shippingValidationErrors, checkoutFieldRefs.current.shipping);
        return;
      }

      if (!billingSameAsShipping) {
        let billingDraftForValidation = billingAddress;
        if (billingAddress.postcode.trim()) {
          const resolvedBillingAddress = await lookupCheckoutAddress('billing', billingAddress);
          if (resolvedBillingAddress) {
            billingDraftForValidation = resolvedBillingAddress;
            setBillingAddress(resolvedBillingAddress);
          }
        }

        const billingValidationErrors = validateCheckoutAddress(
          billingDraftForValidation,
          'Billing'
        );
        setBillingAddressErrors(billingValidationErrors);
        if (Object.keys(billingValidationErrors).length > 0) {
          focusCheckoutField(billingValidationErrors, checkoutFieldRefs.current.billing);
          return;
        }
      }

      checkoutPayload = {
        paymentMethod,
        shippingOptionId: selectedShippingOption.optionId,
        selectedCartItemIds: effectiveSelectedCartItemIds,
        shippingAddress: toCheckoutAddressPayload(shippingAddress),
        ...(billingSameAsShipping
          ? {}
          : { billingAddress: toCheckoutAddressPayload(billingAddress) }),
        ...(paymentMethod === 'cod' ? { codTokenPayment: codTokenPaymentChoice } : {}),
        ...(orderNote.trim() ? { customerNote: orderNote.trim() } : {}),
        ...(cartQuery.data?.coupon?.code ? { couponCode: cartQuery.data.coupon.code } : {}),
        // The figure the buyer was shown. placeOrder aborts if its own total differs.
        ...(quote ? { expectedTotal: Number(quote.expectedTotal) } : {}),
      };
    }

    if (!checkoutPayload) {
      setActionError('Unable to prepare checkout details.');
      return;
    }

    setCheckoutProcessing(true);

    try {
      const order = await placeOrderMutation.mutateAsync(checkoutPayload);
      createdOrderId = order.id;
      const codTokenAmountValue =
        order.codTokenAmount != null ? toPriceNumber(order.codTokenAmount) : null;
      const hasCodTokenAmount = codTokenAmountValue !== null && codTokenAmountValue > 0;

      if (paymentMethod === 'cod') {
        if (!hasCodTokenAmount) {
          setLatestCodTokenAmount(null);
          setRecentOrderContext({
            id: order.id,
            orderNumber: order.orderNumber,
            paymentLabel: getPaymentMethodLabel(paymentMethod),
          });
          setCheckoutMessage(`Order ${order.orderNumber} placed successfully.`);
          setOrderNote('');
          setCouponCode('');
          await cartQuery.refetch();
          navigate(getOrderThankYouPath(order.id));
          return;
        }

        const codTokenAmountLabel = formatCurrency(
          codTokenAmountValue ?? 0,
          order.currency || 'INR'
        );
        const codTokenPaymentDescriptor = `COD token payment of ${codTokenAmountLabel}`;

        setLatestCodTokenAmount({
          amount: codTokenAmountValue ?? 0,
          currency: order.currency || 'INR',
        });

        if (codTokenPaymentChoice === 'offline') {
          setRecentOrderContext({
            id: order.id,
            orderNumber: order.orderNumber,
            paymentLabel: 'COD token pending offline confirmation',
          });
          setCheckoutMessage(
            `Order ${order.orderNumber} created. Token amount ${codTokenAmountLabel} will be paid later.`
          );
          setOrderNote('');
          setCouponCode('');
          await cartQuery.refetch();
          navigate(getOrderThankYouPath(order.id));
          return;
        }

        if (!codTokenGatewayOptions.some((method) => method.value === codTokenGateway)) {
          throw new Error('Select an available online payment gateway for the COD token.');
        }

        setCheckoutMessage(
          `COD token amount ${codTokenAmountLabel}. Continue payment via ${getPaymentMethodLabel(codTokenGateway)}.`
        );

        setRecentOrderContext({
          id: order.id,
          orderNumber: order.orderNumber,
          paymentLabel: `${getPaymentMethodLabel(codTokenGateway)} for COD token`,
        });

        const initiateResult = await initiatePaymentMutation.mutateAsync({
          orderId: order.id,
          gateway: codTokenGateway,
          type: 'cod_token',
        });

        if (codTokenGateway === 'razorpay' || codTokenGateway === 'cashfree') {
          const pay = codTokenGateway === 'razorpay' ? handleRazorpayPayment : handleCashfreePayment;
          await pay(order.orderNumber, initiateResult, codTokenPaymentDescriptor);
          setOrderNote('');
          setCouponCode('');
          await cartQuery.refetch();
          navigate(getOrderThankYouPath(order.id));
          return;
        }

        if (codTokenGateway === 'paytm') {
          await handlePaytmPayment(order.orderNumber, initiateResult, codTokenPaymentDescriptor);
          setOrderNote('');
          setCouponCode('');
          await cartQuery.refetch();
          navigate(getOrderThankYouPath(order.id));
          return;
        }

        if (codTokenGateway === 'payuindia') {
          const opened = openPayUForm(initiateResult.checkoutData);
          if (!opened) {
            throw new Error('PayU checkout data is incomplete.');
          }

          setCheckoutMessage(
            `Order ${order.orderNumber} created. COD token amount ${codTokenAmountLabel}. Complete payment in the opened PayU window.`
          );
          setOrderNote('');
          setCouponCode('');
          await cartQuery.refetch();
          navigate(getOrderThankYouPath(order.id));
          return;
        }

        if (codTokenGateway === 'phonepe') {
          await handlePhonePePayment(order.orderNumber, initiateResult, codTokenPaymentDescriptor);
          setOrderNote('');
          setCouponCode('');
          return;
        }

        throw new Error('Unsupported COD token payment gateway selected.');
      }

      setRecentOrderContext({
        id: order.id,
        orderNumber: order.orderNumber,
        paymentLabel: getPaymentMethodLabel(paymentMethod),
      });

      const initiateResult = await initiatePaymentMutation.mutateAsync({
        orderId: order.id,
        gateway: paymentMethod,
      });

      if (DIRECT_VERIFY_GATEWAYS.includes(paymentMethod)) {
        await verifyPaymentMutation.mutateAsync({
          gateway: paymentMethod,
          payload: { orderId: order.id },
        });
        setCheckoutMessage(`Order ${order.orderNumber} placed successfully.`);
        setOrderNote('');
        setCouponCode('');
        await cartQuery.refetch();
        navigate(getOrderThankYouPath(order.id));
        return;
      }

      if (paymentMethod === 'razorpay' || paymentMethod === 'cashfree') {
        const pay = paymentMethod === 'razorpay' ? handleRazorpayPayment : handleCashfreePayment;
        await pay(order.orderNumber, initiateResult);
        setOrderNote('');
        setCouponCode('');
        await cartQuery.refetch();
        navigate(getOrderThankYouPath(order.id));
        return;
      }

      if (paymentMethod === 'paytm') {
        await handlePaytmPayment(order.orderNumber, initiateResult);
        setOrderNote('');
        setCouponCode('');
        await cartQuery.refetch();
        navigate(getOrderThankYouPath(order.id));
        return;
      }

      if (paymentMethod === 'payuindia') {
        const opened = openPayUForm(initiateResult.checkoutData);
        if (!opened) {
          throw new Error('PayU checkout data is incomplete.');
        }

        setCheckoutMessage(
          `Order ${order.orderNumber} created. Complete PayU payment in the opened window.`
        );
        setOrderNote('');
        setCouponCode('');
        await cartQuery.refetch();
        navigate(getOrderThankYouPath(order.id));
        return;
      }

      if (paymentMethod === 'phonepe') {
        await handlePhonePePayment(order.orderNumber, initiateResult);
        setOrderNote('');
        setCouponCode('');
        return;
      }

      setCheckoutMessage(
        `Order ${order.orderNumber} created and payment initiated. Complete payment via ${paymentMethod}.`
      );
      setOrderNote('');
      setCouponCode('');
      navigate(getOrderThankYouPath(order.id));
    } catch (error) {
      const apiError = error as { data?: { message?: string }; message?: string };
      const message =
        apiError?.data?.message ||
        apiError?.message ||
        (error instanceof Error ? error.message : 'Unable to complete checkout.');

      if (createdOrderId !== null) {
        setCheckoutMessage(`Order placed, but payment could not be completed: ${message}`);
        setOrderNote('');
        setCouponCode('');
        void cartQuery.refetch();
        navigate(getOrderThankYouPath(createdOrderId));
      } else {
        setActionError(message);
      }
    } finally {
      setCheckoutProcessing(false);
    }
  };

  const handleQuantityChange = async (item: CartItem, quantity: number) => {
    if (quantity < 1) {
      return;
    }

    const stockLimit = getCartItemStockLimit(item);
    if (stockLimit !== null && quantity > stockLimit) {
      setActionError(`Only ${stockLimit} item(s) available in stock.`);
      return;
    }

    setActionError(null);
    setPendingItemId(item.id);

    try {
      await updateCartItemMutation.mutateAsync({
        itemId: item.id,
        quantity,
      });
    } catch (error) {
      setActionError(handleApiError(error).message);
    } finally {
      setPendingItemId(null);
    }
  };

  const queueQuantityUpdate = (item: CartItem, rawValue: string, immediate: boolean = false) => {
    setQuantityInputs((previous) => ({
      ...previous,
      [item.id]: rawValue,
    }));

    const existingTimer = quantityDebounceTimersRef.current[item.id];
    if (existingTimer) {
      clearTimeout(existingTimer);
      quantityDebounceTimersRef.current[item.id] = null;
    }

    const runUpdate = () => {
      const quantityLimitMessage = getCartQuantityLimitMessage(rawValue, item);
      const normalizedQuantity = parseCartQuantityInput(rawValue, item);

      setQuantityInputErrors((previous) => {
        const next = { ...previous };
        if (quantityLimitMessage) {
          next[item.id] = quantityLimitMessage;
        } else {
          delete next[item.id];
        }
        return next;
      });

      setQuantityInputs((previous) => ({
        ...previous,
        [item.id]: String(normalizedQuantity),
      }));

      if (normalizedQuantity !== item.quantity) {
        void handleQuantityChange(item, normalizedQuantity);
      }
    };

    if (immediate) {
      runUpdate();
      return;
    }

    quantityDebounceTimersRef.current[item.id] = setTimeout(() => {
      runUpdate();
      quantityDebounceTimersRef.current[item.id] = null;
    }, 450);
  };

  const handleRemoveItem = async (itemId: number) => {
    setActionError(null);
    setPendingItemId(itemId);

    try {
      await removeCartItemMutation.mutateAsync({ itemId });
    } catch (error) {
      setActionError(handleApiError(error).message);
    } finally {
      setPendingItemId(null);
    }
  };

  const handleClearCart = async () => {
    setActionError(null);

    try {
      await clearCartMutation.mutateAsync(undefined);
    } catch (error) {
      setActionError(handleApiError(error).message);
    }
  };

  const handleApplyCoupon = async () => {
    const trimmedCouponCode = couponCode.trim();

    if (!trimmedCouponCode) {
      setCouponNotice({
        tone: 'error',
        message: 'Enter a coupon code before applying it.',
      });
      return;
    }

    setCouponNotice(null);

    try {
      await applyCartCouponMutation.mutateAsync({
        code: trimmedCouponCode,
      });
      setCouponCode('');
      setCouponNotice({
        tone: 'success',
        message: `Coupon ${trimmedCouponCode.toUpperCase()} applied successfully.`,
      });
    } catch (error) {
      setCouponNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponNotice(null);

    try {
      await removeCartCouponMutation.mutateAsync(undefined);
      setCouponCode('');
      setCouponNotice({
        tone: 'success',
        message: 'Coupon removed from your cart.',
      });
    } catch (error) {
      setCouponNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  if (!user) {
    return (
      <section className="bg-[#f3f5fa] px-3 py-6 md:px-6">
        <div className="mx-auto w-full max-w-7xl rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-xl font-semibold text-slate-900">Your cart</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please sign in to view and manage your cart.
          </p>
          <Button type="button" onClick={() => navigate(getAuthPath('login', '/cart'))} className="mt-4">
            Sign in
          </Button>
        </div>
      </section>
    );
  }

  if (cartQuery.isLoading) {
    return (
      <section className="bg-[#f3f5fa] px-3 py-6 md:px-6">
        <div className="mx-auto w-full max-w-7xl space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`cart-skeleton-${index}`}
              className="h-28 animate-pulse rounded-lg bg-slate-200"
            />
          ))}
        </div>
      </section>
    );
  }

  if (cartQuery.isError) {
    return (
      <section className="bg-[#f3f5fa] px-3 py-6 md:px-6">
        <div className="mx-auto w-full max-w-7xl rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{handleApiError(cartQuery.error).message}</p>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => cartQuery.refetch()}
            className="mt-3"
          >
            Retry
          </Button>
        </div>
      </section>
    );
  }

  const hasRecentOrder = Boolean(recentOrderContext);
  const checkoutStatusTitle = checkoutMessage
    ? 'Order placed successfully'
    : hasRecentOrder && isCheckoutPending
      ? 'Processing your order'
      : hasRecentOrder && actionError
        ? 'Order created. Payment pending'
        : 'Your cart is empty';
  const checkoutStatusMessage = checkoutMessage
    ? checkoutMessage
    : hasRecentOrder && isCheckoutPending
      ? `Order ${recentOrderContext?.orderNumber} created. Please complete payment via ${recentOrderContext?.paymentLabel}.`
      : hasRecentOrder && actionError
        ? `Order ${recentOrderContext?.orderNumber} was created, but payment could not be completed: ${actionError}`
        : 'Add products to your cart to continue shopping.';

  if (!cart || cart.items.length === 0) {
    return (
      <section className="bg-[#f3f5fa] px-3 py-6 md:px-6">
        <div className="mx-auto w-full max-w-7xl rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-xl font-semibold text-slate-900">{checkoutStatusTitle}</h1>
          <p className="mt-2 text-sm text-slate-600">{checkoutStatusMessage}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/product">Continue shopping</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/profile?tab=orders">View orders</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // ---- Order summary figures ----
  //
  // Every value below is read straight from the server quote. Nothing here is derived,
  // prorated, or re-rounded on the client: the page previously kept a parallel
  // implementation of the pricing rules, and it disagreed with the amount actually
  // charged on discounts, COD, NEFT, rounding and tax. If a number is missing, the
  // answer is to return it from POST /cart/quote - not to compute it here.
  const cartCurrency = quote?.currency || cart.currency || 'INR';
  const isCodSelected = paymentMethod === 'cod';

  const subtotalValue =
    toPriceNumber(quote?.subtotalTaxable) ?? toPriceNumber(quote?.subtotal) ?? 0;
  const shippingValue = toPriceNumber(quote?.shippingTotal) ?? 0;
  const shippingTaxValue = toPriceNumber(quote?.shippingTax) ?? 0;
  // Coupon discount ONLY. quote.discountTotal is the combined figure (coupon + NEFT),
  // and the NEFT portion already has its own row - reading discountTotal here showed
  // the same amount twice whenever there was no coupon.
  const discountValue =
    quote?.coupon && quote.coupon.applied
      ? (toPriceNumber(quote.coupon.discountAmountTaxable) ??
        toPriceNumber(quote.coupon.discountAmount) ??
        0)
      : 0;
  const rawCodCharge = toPriceNumber(quote?.codChargeAmount ?? null);
  const codChargeTaxValue = toPriceNumber(quote?.codChargeTax) ?? 0;
  const hasCodCharge = isCodSelected && rawCodCharge !== null && rawCodCharge > 0;
  const codChargeValue = hasCodCharge ? rawCodCharge + codChargeTaxValue : 0;
  const taxValue = (toPriceNumber(quote?.taxTotal) ?? 0) - codChargeTaxValue;
  const bacsDiscountValue =
    toPriceNumber(quote?.bacsDiscountTaxable) ?? toPriceNumber(quote?.bacsDiscount) ?? 0;
  // quote.roundOff is deliberately not shown in the cart summary. It is still returned
  // by the API and still belongs on the tax invoice, where the rows must reconcile.
  const totalValue = toPriceNumber(quote?.total) ?? 0;

  const cartCodTokenAmountValue = toPriceNumber(quote?.codTokenAmount ?? null);
  const hasCartCodTokenAmount = isCodSelected && cartCodTokenAmountValue !== null;

  // GST bifurcation, grouped by slab from the server's per-line tax. Each line's tax is
  // already net of its share of the discounts, so these rows sum to the GST charged.
  const gstBreakdownRows = (() => {
    const slabTotals = new Map<string, number>();

    (quote?.lines ?? []).forEach((line) => {
      const amount = toPriceNumber(line.tax) ?? 0;
      if (amount <= 0) return;
      const slabKey = (toPriceNumber(line.gstRate) ?? 0).toFixed(2);
      slabTotals.set(slabKey, roundToCurrency((slabTotals.get(slabKey) ?? 0) + amount));
    });

    const rows = Array.from(slabTotals.entries())
      .map(([rate, amount]) => ({
        label: `Product Tax @ ${Number(rate).toFixed(2)}%`,
        rate,
        amount,
      }))
      .sort((left, right) => Number(left.rate) - Number(right.rate));

    if (shippingTaxValue > 0) {
      rows.push({ label: 'Shipping Tax', rate: 'shipping', amount: shippingTaxValue });
    }

    return rows.filter((row) => row.amount > 0);
  })();
  // When COD token money applies, the amount due on delivery is what the buyer actually
  // needs to have ready, so it becomes the emphasised figure and the order Total steps
  // down to a supporting line. Without a token there is only one figure, so Total keeps
  // the emphasis itself.
  const codTokenSummarySection = hasCartCodTokenAmount ? (
    <div className="mt-2 border-t border-[#e4eaf4] pt-2">
      <div className="flex items-center justify-between text-[#0f9d76]">
        <span className="text-xs font-medium md:text-sm">Token amount to pay</span>
        <span className="text-sm font-semibold md:text-base">
          - {formatCurrency(cartCodTokenAmountValue ?? 0, cartCurrency)}
        </span>
      </div>
    </div>
  ) : null;
  const totalSummarySection = (
    <div className="mt-2 border-t border-[#e4eaf4] pt-2">
      <div className="flex items-center justify-between text-[#2b4f7b]">
        <span
          className={
            hasCartCodTokenAmount
              ? 'text-xs font-medium md:text-sm'
              : 'text-xs font-semibold md:text-sm'
          }
        >
          Total
        </span>
        <span
          className={
            hasCartCodTokenAmount
              ? 'text-sm font-semibold text-[#4a5f7f] md:text-base'
              : 'text-base font-bold text-[#2f3f59] md:text-lg'
          }
        >
          {formatCurrency(totalValue, cartCurrency)}
        </span>
      </div>
    </div>
  );
  const payableAmountSummarySection = hasCartCodTokenAmount ? (
    // Neutral dark, not red: this is the normal amount to pay the courier, not a warning.
    <div className="mt-2 border-t border-[#e4eaf4] pt-2">
      <div className="flex items-center justify-between text-[#2b4f7b]">
        <span className="text-xs font-semibold md:text-sm">Total COD Payable Amount</span>
        <span className="text-base font-bold text-[#2f3f59] md:text-lg">
          {formatCurrency(totalValue - (cartCodTokenAmountValue ?? 0), cartCurrency)}
        </span>
      </div>
    </div>
  ) : null;
  const canProceedToCheckout =
    (effectiveAddressMode === 'manual' ? true : Boolean(hasSavedAddresses && selectedAddressId)) &&
    hasSelectedCartItems &&
    !hasSelectedItemsOutOfStock &&
    !paymentMethodsAreLoading &&
    !paymentGatewaysErrorMessage &&
    hasAvailablePaymentMethod &&
    hasSelectedPaymentMethod &&
    shippingCalculationStatus !== 'loading' &&
    Boolean(selectedShippingOption);
  const checkoutBlockerMessage = hasSelectedItemsOutOfStock
    ? 'One or more selected items are out of stock. Please remove them to proceed.'
    : !canProceedToCheckout && effectiveAddressMode !== 'manual' && !hasSavedAddresses
      ? 'Address is not added. Please add a delivery address to proceed.'
      : null;
  const paymentMethodSelectionDisabled =
    paymentMethodsAreLoading || Boolean(paymentGatewaysErrorMessage) || !hasAvailablePaymentMethod;
  const paymentMethodSection = (
    <div className="mt-4">
      <label className="mb-2 block text-sm font-semibold text-[#223654]">Payment Method</label>
      {paymentMethodsAreLoading ? (
        <p className="mb-2 text-sm text-[#5a6d88]">Loading available payment methods...</p>
      ) : null}
      {paymentGatewaysErrorMessage ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <span>{paymentGatewaysErrorMessage}</span>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              void paymentGatewaysQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}
      {!paymentMethodsAreLoading && !paymentGatewaysErrorMessage && !hasAvailablePaymentMethod ? (
        <p className="mb-2 text-sm text-[#5a6d88]">
          No supported payment methods are available right now.
        </p>
      ) : null}
      <div className="space-y-0.5">
        {paymentMethodDisplayOptions.map((method) => {
          const isSelected = hasSelectedPaymentMethod && paymentMethod === method.value;
          const showBacsDiscountBadge = method.value === 'bacs' && bacsDiscountPercentage > 0;

          return (
            <label
              key={method.value}
              className={`flex cursor-pointer items-center gap-2 py-0.5 text-sm transition ${
                isSelected ? 'text-[#1d3f6a]' : 'text-[#315173]'
              } ${paymentMethodSelectionDisabled || method.disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <input
                type="radio"
                name="payment-method"
                value={method.value}
                checked={isSelected}
                onChange={() => {
                  if (method.disabled) {
                    return;
                  }
                  setPaymentMethod(method.value as PaymentGateway);
                  setActionError(null);
                }}
                disabled={paymentMethodSelectionDisabled || method.disabled}
                className="h-4 w-4 accent-[#1f67a9]"
              />
              <span className={isSelected ? 'font-semibold' : 'font-medium'}>{method.label}</span>
              {showBacsDiscountBadge ? (
                <span className="rounded-full bg-[#e8f4eb] px-2 py-0.5 text-[11px] font-semibold text-[#1f7a38]">
                  {bacsDiscountPercentage.toFixed(2)}% off
                </span>
              ) : null}
              {method.disabledReason ? (
                <span className="text-xs font-medium text-red-600">{method.disabledReason}</span>
              ) : null}
            </label>
          );
        })}
      </div>

      {paymentMethod === 'cod' ? (
        <div className="mt-2">
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 md:text-sm">
            <p className="font-semibold">
              Please take note of the following information before placing order on Cash On
              Delivery:
            </p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4">
              <li>After placing your order, our executive will call you to confirm the details.</li>
              <li>
                You are required to make an advance payment as token amount for the total amount of
                your order. The remaining amount can be paid upon delivery.
              </li>
            </ol>
          </div>

          <p className="mt-2 text-sm font-semibold text-[#223654]">COD Token Payment</p>
          <div className="mt-1 inline-flex rounded-full border border-[#d7dfed] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setCodTokenPaymentChoice('online');
                setActionError(null);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition md:text-sm ${
                codTokenPaymentChoice === 'online' ? 'bg-[#1f67a9] text-white' : 'text-[#315173]'
              }`}
            >
              Pay now
            </button>
            <button
              type="button"
              onClick={() => {
                setCodTokenPaymentChoice('offline');
                setActionError(null);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition md:text-sm ${
                codTokenPaymentChoice === 'offline' ? 'bg-[#1f67a9] text-white' : 'text-[#315173]'
              }`}
            >
              Pay later
            </button>
          </div>

          {latestCodTokenAmount ? (
            <p className="mt-1.5 text-xs text-[#315173] md:text-sm">
              Token amount:{' '}
              {formatCurrency(latestCodTokenAmount.amount, latestCodTokenAmount.currency)}
            </p>
          ) : null}

          {codTokenPaymentChoice === 'online' ? (
            <div className="mt-1.5">
              <CheckoutSelect
                value={
                  codTokenGatewayOptions.some((method) => method.value === codTokenGateway)
                    ? codTokenGateway
                    : undefined
                }
                onChange={(value) => {
                  setCodTokenGateway(value as PaymentGateway);
                  setActionError(null);
                }}
                disabled={!codTokenGatewayOptions.length}
                placeholder="Choose an online gateway for COD token"
                options={codTokenGatewayOptions}
              />
              {!codTokenGatewayOptions.length ? (
                <p className="mt-2 text-xs text-red-700 md:text-sm">
                  No online token gateway is available right now.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-[#4f6280] md:text-sm">
              If token money is required by backend, it will be collected later.
            </p>
          )}
        </div>
      ) : null}

      {paymentMethod === 'bacs' ? (
        <div className="mt-2">
          <p className="text-sm font-semibold text-[#223654]">
            {paymentBankDetailsType === 'international'
              ? 'International Bank Transfer Details'
              : 'Direct Bank Transfer Details'}
          </p>
          {paymentBankDetailsQuery.isLoading ? (
            <p className="mt-1.5 text-xs text-[#5a6d88] md:text-sm">Loading bank details...</p>
          ) : null}
          {paymentBankDetailsErrorMessage ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-red-700 md:text-sm">
              <span>{paymentBankDetailsErrorMessage}</span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  void paymentBankDetailsQuery.refetch();
                }}
              >
                Retry
              </Button>
            </div>
          ) : null}
          {!paymentBankDetailsQuery.isLoading &&
          !paymentBankDetailsErrorMessage &&
          !paymentBankDetailsQuery.data ? (
            <p className="mt-1.5 text-xs text-[#5a6d88] md:text-sm">
              Bank details are not available right now.
            </p>
          ) : null}
          {paymentBankDetailsQuery.data ? (
            <div className="mt-1.5 space-y-1 text-xs text-[#315173] md:text-sm">
              <p>
                <span className="font-semibold text-[#223654]">Beneficiary:</span>{' '}
                {paymentBankDetailsQuery.data.beneficiaryName}
              </p>
              <p>
                <span className="font-semibold text-[#223654]">Bank:</span>{' '}
                {paymentBankDetailsQuery.data.bankName}
              </p>
              <p>
                <span className="font-semibold text-[#223654]">Account Number:</span>{' '}
                {paymentBankDetailsQuery.data.accountNumber}
              </p>
              <p>
                <span className="font-semibold text-[#223654]">IFSC:</span>{' '}
                {paymentBankDetailsQuery.data.ifscCode}
              </p>
              {isInternationalPaymentBankDetails(paymentBankDetailsQuery.data) ? (
                <p>
                  <span className="font-semibold text-[#223654]">SWIFT Code:</span>{' '}
                  {paymentBankDetailsQuery.data.swiftCode}
                </p>
              ) : null}
              <p>
                <span className="font-semibold text-[#223654]">Account Type:</span>{' '}
                {paymentBankDetailsQuery.data.accountType}
              </p>
              {isDomesticPaymentBankDetails(paymentBankDetailsQuery.data) &&
              paymentBankDetailsQuery.data.upiId ? (
                <p>
                  <span className="font-semibold text-[#223654]">UPI ID:</span>{' '}
                  {paymentBankDetailsQuery.data.upiId}
                </p>
              ) : null}
              {isDomesticPaymentBankDetails(paymentBankDetailsQuery.data) &&
              paymentBankDetailsQuery.data.qrCode ? (
                <div className="pt-2">
                  <p className="font-semibold text-[#223654]">UPI QR Code:</p>
                  <a
                    href={paymentBankDetailsQuery.data.qrCode}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block"
                  >
                    <img
                      src={paymentBankDetailsQuery.data.qrCode}
                      alt="UPI QR code for payment"
                      className="h-36 w-36 rounded border border-[#d7dfed] bg-white object-contain"
                      loading="lazy"
                    />
                  </a>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <section className="bg-[#f3f5fa] px-3 py-4 pb-44 md:px-6 md:py-6 md:pb-6">
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_430px] xl:items-start">
          <div className="xl:sticky xl:top-4 xl:self-start">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h1 className="text-lg font-semibold text-[#1f2a44] md:text-xl">Shopping cart</h1>
              <Button
                type="button"
                onClick={() => {
                  void handleClearCart();
                }}
                disabled={clearCartMutation.isPending}
                variant="outline"
                size="xs"
              >
                {clearCartMutation.isPending ? 'Clearing...' : 'Clear cart'}
              </Button>
            </div>

            <div className="hidden grid-cols-[minmax(0,1.6fr)_140px_220px] rounded-md border border-[#d7dfed] bg-[#f8fbff] px-6 py-3 text-xs font-semibold text-[#253b5b] md:grid md:text-sm">
              <span>Product</span>
              <span>Unit Price</span>
              <span className="text-right">Qty / Total</span>
            </div>

            <div className="mt-3 rounded-[14px] border border-[#d7dfed] bg-white px-4 py-4 md:px-5">
              <div className="mb-4 flex items-center gap-2 border-b border-[#e5ebf4] pb-3">
                <input
                  type="checkbox"
                  checked={areAllCartItemsSelected}
                  onChange={(event) => {
                    setSelectedCartItemIds(event.target.checked ? allCartItemIds : []);
                    setActionError(null);
                  }}
                  className="h-4 w-4 rounded border-[#b8c5da] text-[#1e68ab] focus:ring-[#1e68ab]"
                />
                <Store size={16} className="text-[#2a5f93]" />
                <span className="text-base leading-none text-[#1e5f99] md:text-lg">
                  Printer Point
                </span>
              </div>

              {actionError ? (
                <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {actionError}
                </p>
              ) : null}

              <div className="space-y-3">
                {cart.items.map((item) => {
                  const unitPrice = getItemUnitPrice(item);
                  const lineTotal = unitPrice !== null ? unitPrice * item.quantity : null;
                  const itemTaxAmount = getItemTaxAmount(item);
                  const priceBreakdown = getCartItemPriceBreakdown(item);
                  const stockLimit = getCartItemStockLimit(item);
                  const quantityInputValue = quantityInputs[item.id] ?? String(item.quantity);
                  const isItemPending =
                    pendingItemId === item.id &&
                    (updateCartItemMutation.isPending || removeCartItemMutation.isPending);

                  return (
                    <article
                      key={item.id}
                      className="grid gap-3 border-b border-[#edf1f7] pb-3 last:border-b-0 last:pb-0 md:grid-cols-[minmax(0,1.6fr)_140px_220px] md:items-start"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedCartItemIdSet.has(item.id)}
                          onChange={(event) => {
                            setSelectedCartItemIds((previous) => {
                              const currentSelection = previous ?? allCartItemIds;

                              if (event.target.checked) {
                                return currentSelection.includes(item.id)
                                  ? currentSelection
                                  : [...currentSelection, item.id];
                              }

                              return currentSelection.filter((itemId) => itemId !== item.id);
                            });
                            setActionError(null);
                          }}
                          className="h-4 w-4 shrink-0 rounded border-[#b8c5da] text-[#1e68ab] focus:ring-[#1e68ab]"
                        />
                        <img
                          src={getItemImageUrl(item)}
                          alt={item.product.primaryImage?.altText ?? item.product.name}
                          className="h-[54px] w-[54px] shrink-0 rounded border border-[#dfe6f2] object-contain p-1"
                        />
                        <Link
                          to={`/product/${item.product.slug}`}
                          className="line-clamp-2 text-xs leading-5 font-medium text-[#2c3f5d] hover:text-[#1f67a9] md:text-sm"
                        >
                          {item.product.name}
                        </Link>
                        {stockLimit === 0 && (
                          <div className="mt-0.5 inline-block self-start rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600 uppercase">
                            Out of stock
                          </div>
                        )}
                        {item.variation ? (
                          <p className="text-[11px] leading-4 text-[#64748b] md:text-xs">
                            {getVariationLabel(item.variation)}
                            {item.variation.sku ? ` â€¢ SKU: ${item.variation.sku}` : ''}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <div className="mt-1 space-y-1 text-[11px] text-[#4b6183]">
                          <div className="flex items-center gap-1.5">
                            <span className="min-w-[86px] font-medium">MRP:</span>
                            <span className="line-through">
                              {priceBreakdown.mrp !== null
                                ? formatCurrency(priceBreakdown.mrp, cartCurrency)
                                : '-'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="min-w-[86px] font-medium">Regular Price:</span>
                            <span
                              className={
                                priceBreakdown.isOnSale
                                  ? 'font-semibold text-[#1f3551] line-through'
                                  : 'text-sm leading-none font-bold text-[#1f67a9] md:text-lg'
                              }
                            >
                              {priceBreakdown.price !== null
                                ? formatCurrency(priceBreakdown.price, cartCurrency)
                                : '-'}
                            </span>
                          </div>
                          {priceBreakdown.isOnSale ? (
                            <div className="flex items-center gap-1.5">
                              <span className="min-w-[86px] font-medium">Sale Price:</span>
                              <span className="text-sm leading-none font-bold text-[#1f67a9] md:text-lg">
                                {priceBreakdown.salePrice !== null
                                  ? formatCurrency(priceBreakdown.salePrice, cartCurrency)
                                  : '-'}
                              </span>
                            </div>
                          ) : null}
                        </div>
                        {priceBreakdown.discountPercent ? (
                          <div className="mt-1">
                            <span className="inline-flex rounded bg-rose-600 px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                              {priceBreakdown.discountPercent}% OFF
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="flex flex-col items-end gap-1">
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              disabled={isItemPending}
                              onClick={() => {
                                void handleRemoveItem(item.id);
                              }}
                              variant="ghost"
                              size="icon-xs"
                              aria-label="Remove product"
                            >
                              <Trash2 size={16} />
                            </Button>
                            <div className="inline-flex h-[36px] shrink-0 items-center overflow-hidden rounded-md border border-[#d1dcec] bg-[#f7fbff]">
                              <Button
                                type="button"
                                disabled={isItemPending || item.quantity <= 1}
                                onClick={() => {
                                  const nextQuantity = Math.max(1, item.quantity - 1);
                                  setQuantityInputErrors((previous) => {
                                    const next = { ...previous };
                                    delete next[item.id];
                                    return next;
                                  });
                                  queueQuantityUpdate(item, String(nextQuantity), true);
                                }}
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Decrease quantity"
                              >
                                <span className="text-sm leading-none font-bold">-</span>
                              </Button>
                              <input
                                type="number"
                                min={1}
                                max={stockLimit !== null ? Math.min(100, stockLimit) : 100}
                                value={quantityInputValue}
                                onFocus={() => {
                                  activeQuantityInputItemIdRef.current = item.id;
                                }}
                                onChange={(event) => {
                                  queueQuantityUpdate(item, event.target.value);
                                }}
                                onBlur={(event) => {
                                  queueQuantityUpdate(item, event.target.value, true);
                                  activeQuantityInputItemIdRef.current = null;
                                }}
                                onKeyDown={(event) => {
                                  if (
                                    event.key === 'e' ||
                                    event.key === 'E' ||
                                    event.key === '+' ||
                                    event.key === '-'
                                  ) {
                                    event.preventDefault();
                                  }
                                }}
                                className="h-full max-w-[56px] min-w-[46px] [appearance:textfield] border-x border-[#d1dcec] bg-transparent px-2 text-center text-sm font-semibold text-[#1f3555] outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                aria-label="Quantity"
                                disabled={isItemPending}
                              />
                              <Button
                                type="button"
                                disabled={
                                  isItemPending ||
                                  (stockLimit !== null && item.quantity >= stockLimit)
                                }
                                onClick={() => {
                                  const maxAllowed =
                                    stockLimit !== null ? Math.min(100, stockLimit) : 100;
                                  const nextQuantity = Math.min(maxAllowed, item.quantity + 1);
                                  setQuantityInputErrors((previous) => {
                                    const next = { ...previous };
                                    delete next[item.id];
                                    return next;
                                  });
                                  queueQuantityUpdate(item, String(nextQuantity), true);
                                }}
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Increase quantity"
                              >
                                <span className="text-sm leading-none font-bold">+</span>
                              </Button>
                            </div>
                          </div>
                          {quantityInputErrors[item.id] ? (
                            <p className="mt-1 max-w-[220px] text-right text-xs font-medium text-red-600">
                              {quantityInputErrors[item.id]}
                            </p>
                          ) : null}
                        </div>
                        <p className="text-right text-sm leading-none font-semibold text-[#1e3d63] md:text-base">
                          {lineTotal !== null
                            ? formatCurrency(lineTotal, cartCurrency)
                            : 'Price on request'}
                        </p>
                        <p className="text-right text-xs leading-none text-[#4b6183]">
                          GST {formatTaxSlab(item.gstRate)} (
                          {itemTaxAmount !== null
                            ? formatCurrency(itemTaxAmount, cartCurrency)
                            : 'N/A'}
                          )
                        </p>
                        <p className="-mt-1 text-right text-[11px] leading-none text-[#6a7d99]">
                          inclusive
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="mt-2 border-t border-[#e5ebf4] pt-3 text-center">
                <Link
                  to="/product"
                  className="text-sm font-semibold text-[#1e68ab] hover:underline"
                >
                  Shop more
                </Link>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-semibold text-[#223654]">
                Delivery Address
              </label>

              <div className="inline-flex rounded-full border border-[#d7dfed] bg-[#f8fbff] p-1">
                <button
                  type="button"
                  disabled={!hasSavedAddresses}
                  onClick={() => {
                    setAddressMode('saved');
                    setActionError(null);
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition md:text-sm ${
                    effectiveAddressMode === 'saved' ? 'bg-[#1f67a9] text-white' : 'text-[#315173]'
                  } disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  Saved address
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddressMode('manual');
                    setActionError(null);
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition md:text-sm ${
                    effectiveAddressMode === 'manual' ? 'bg-[#1f67a9] text-white' : 'text-[#315173]'
                  }`}
                >
                  Enter manually
                </button>
              </div>

              {effectiveAddressMode === 'saved' ? (
                <>
                  <div className="mt-3">
                    {addressesQuery.isLoading ? (
                      <div className="flex flex-col items-center justify-center space-y-4 rounded-xl border border-dashed py-12 text-[#7e8795]">
                        <Loader2 className="h-8 w-8 animate-spin" />
                        <p className="font-outfit text-sm font-medium">Loading your addresses...</p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-3">
                          {addresses.map((address) => (
                            <div
                              key={address.id}
                              onClick={() => {
                                setSelectedAddressId(String(address.id));
                                setActionError(null);
                              }}
                              className={`group relative flex cursor-pointer flex-col gap-4 rounded-xl border p-5 transition-all duration-200 ${
                                selectedAddressId === String(address.id)
                                  ? 'border-[#24548b] bg-[#f4f9ff] shadow-[0_2px_10px_-3px_rgba(36,84,139,0.15)]'
                                  : 'border-[#e2e8f0] bg-white hover:border-[#cbd5e1] hover:bg-[#f8fafc]'
                              }`}
                            >
                              <div className="flex items-start gap-4">
                                {/* Radio Indicator */}
                                <div
                                  className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                                    selectedAddressId === String(address.id)
                                      ? 'border-[#24548b] bg-[#24548b]'
                                      : 'border-[#cbd5e1] bg-white group-hover:border-[#94a3b8]'
                                  }`}
                                >
                                  {selectedAddressId === String(address.id) && (
                                    <div className="h-2 w-2 rounded-full bg-white" />
                                  )}
                                </div>

                                {/* Address Info */}
                                <div className="flex flex-1 flex-col">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-outfit text-[16px] font-semibold text-[#1e293b]">
                                      {address.name}
                                    </h4>
                                    <span className="rounded-full border border-[#d7e5f5] bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#24548b] uppercase shadow-sm">
                                      {formatAddressEnumLabel(address.addressType)}
                                    </span>
                                    <span className="rounded-full border border-[#e2e8f0] bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wider text-[#64748b] uppercase shadow-sm">
                                      {formatAddressEnumLabel(address.addressLocation)}
                                    </span>
                                  </div>

                                  <div className="mt-1.5 flex flex-col gap-1 text-[14px] leading-relaxed text-[#475569]">
                                    <span className="font-medium text-[#334155]">
                                      {address.countryCode} {address.phoneNumber}
                                    </span>
                                    <span className="mt-0.5 whitespace-pre-wrap text-[#1e293b]">
                                      {address.address}
                                    </span>
                                    <span>
                                      {address.city}, {address.state} {address.zip},{' '}
                                      {address.country}
                                    </span>
                                  </div>
                                </div>

                                {/* Edit Button */}
                                <button
                                  type="button"
                                  className="shrink-0 rounded-full p-2 text-[#94a3b8] transition-colors hover:bg-[#e2e8f0] hover:text-[#0f172a]"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAddressToEdit(address);
                                    setIsAddressDrawerOpen(true);
                                  }}
                                  aria-label="Edit address"
                                  title="Edit address"
                                >
                                  <Pencil size={18} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          className="mt-3 w-full border-dashed border-[#d5e3f0] text-[#1f67a9] hover:bg-[#f4f9ff]"
                          onClick={() => {
                            setAddressToEdit(null);
                            setIsAddressDrawerOpen(true);
                          }}
                        >
                          <Plus size={16} className="mr-2" />
                          Add New Address
                        </Button>
                      </>
                    )}
                  </div>

                  {addressesQuery.error ? (
                    <p className="mt-2 text-xs text-red-700">
                      {handleApiError(addressesQuery.error).message}
                    </p>
                  ) : null}
                  {!addressesQuery.isLoading && !hasSavedAddresses ? (
                    <p className="mt-2 text-xs text-[#4f617d]">
                      No saved address found. Use manual entry below to place the order.
                    </p>
                  ) : null}
                </>
              ) : (
                <div className="mt-3 space-y-4 rounded-[14px] border border-[#d7dfed] bg-white p-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#223654] md:text-base">
                      Shipping Address
                    </h2>
                    <p className="mt-1 text-xs text-[#5a6d88] md:text-sm">
                      Enter the address details you want to use for this order.
                    </p>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <Input
                        label="First Name"
                        value={shippingAddress.firstName}
                        onChange={(event) =>
                          updateShippingAddressField('firstName', event.target.value)
                        }
                        error={shippingAddressErrors.firstName}
                        required
                        nativeRequired
                        ref={setCheckoutFieldRef('shipping', 'firstName')}
                      />
                    </div>
                    <div>
                      <Input
                        label="Last Name"
                        value={shippingAddress.lastName}
                        onChange={(event) =>
                          updateShippingAddressField('lastName', event.target.value)
                        }
                      />
                    </div>
                    <div>
                      <PhoneInput
                        label="Phone"
                        value={shippingFullPhoneNumber}
                        onChange={updateShippingPhoneField}
                        placeholder="Enter phone number with country code"
                        defaultCountry={getCountryIso2(shippingAddress.country) ?? 'in'}
                        country={getCountryIso2(shippingAddress.country) ?? 'in'}
                        error={shippingAddressErrors.phone}
                        required
                        ref={setCheckoutFieldRef('shipping', 'phone')}
                      />
                    </div>
                    <div>
                      <Input
                        label="Email"
                        type="email"
                        value={shippingAddress.email}
                        onChange={(event) =>
                          updateShippingAddressField('email', event.target.value)
                        }
                        error={shippingAddressErrors.email}
                        required
                        nativeRequired
                        ref={setCheckoutFieldRef('shipping', 'email')}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Input
                        label="Company"
                        value={shippingAddress.company}
                        onChange={(event) =>
                          updateShippingAddressField('company', event.target.value)
                        }
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Input
                        label="Address Line 1"
                        value={shippingAddress.address1}
                        onChange={(event) =>
                          updateShippingAddressField('address1', event.target.value)
                        }
                        error={shippingAddressErrors.address1}
                        required
                        nativeRequired
                        ref={setCheckoutFieldRef('shipping', 'address1')}
                      />
                    </div>
                    <Input
                      label="Postal Code"
                      value={shippingAddress.postcode}
                      onChange={(event) => {
                        const normalizedPostalCode = event.target.value.toUpperCase();
                        updateShippingAddressField('postcode', normalizedPostalCode);
                        queuePostalLookup('shipping', {
                          ...shippingAddress,
                          postcode: normalizedPostalCode,
                        });
                      }}
                      onBlur={(event) => {
                        const normalizedPostalCode = event.target.value.trim().toUpperCase();
                        updateShippingAddressField('postcode', normalizedPostalCode);
                        queuePostalLookup(
                          'shipping',
                          {
                            ...shippingAddress,
                            postcode: normalizedPostalCode,
                          },
                          true
                        );
                      }}
                      error={shippingAddressErrors.postcode}
                      required
                      nativeRequired
                      ref={setCheckoutFieldRef('shipping', 'postcode')}
                      suffix={
                        addressLookupLoading === 'shipping' ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#657084]" />
                        ) : undefined
                      }
                    />
                    <Input
                      label="City"
                      value={shippingAddress.city}
                      onChange={(event) => updateShippingAddressField('city', event.target.value)}
                      error={shippingAddressErrors.city}
                      required
                      nativeRequired
                      ref={setCheckoutFieldRef('shipping', 'city')}
                    />
                    <Input
                      label="State"
                      value={shippingAddress.state}
                      readOnly
                      error={shippingAddressErrors.state}
                      required
                      nativeRequired
                      ref={setCheckoutFieldRef('shipping', 'state')}
                    />
                    <div className="space-y-1.5">
                      <Label
                        className={cn(
                          'text-muted-foreground text-xs font-semibold sm:text-[0.8rem]',
                          shippingAddressErrors.country && 'text-destructive'
                        )}
                      >
                        Country <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={shippingAddress.country || undefined}
                        onValueChange={(value) => {
                          updateShippingCountryField(value);
                          if (shippingAddress.postcode.trim()) {
                            queuePostalLookup('shipping', {
                              ...shippingAddress,
                              country: value,
                              countryCode:
                                COUNTRY_DIAL_CODE_BY_NAME[value] ?? shippingAddress.countryCode,
                            });
                          }
                        }}
                      >
                        <SelectTrigger
                          ref={setCheckoutFieldRef('shipping', 'country')}
                          className={cn(
                            '!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f]',
                            shippingAddressErrors.country && '!border-destructive'
                          )}
                        >
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRY_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {shippingAddressErrors.country ? (
                        <p className="text-destructive mt-1 flex items-center gap-1 text-xs font-semibold">
                          <Info className="h-3.5 w-3.5" />
                          {shippingAddressErrors.country}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm font-medium text-[#223654]">
                    <input
                      type="checkbox"
                      checked={billingSameAsShipping}
                      onChange={(event) => {
                        setBillingSameAsShipping(event.target.checked);
                        setActionError(null);
                        if (event.target.checked) {
                          setBillingAddressErrors({});
                        }
                      }}
                      className="h-4 w-4 rounded border-[#b8c5da] text-[#1e68ab] focus:ring-[#1e68ab]"
                    />
                    Billing address is the same as shipping
                  </label>

                  {!billingSameAsShipping ? (
                    <div className="space-y-4 border-t border-[#e5ebf4] pt-4">
                      <div>
                        <h2 className="text-sm font-semibold text-[#223654] md:text-base">
                          Billing Address
                        </h2>
                        <p className="mt-1 text-xs text-[#5a6d88] md:text-sm">
                          Enter a separate billing address for this order.
                        </p>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <Input
                            label="First Name"
                            value={billingAddress.firstName}
                            onChange={(event) =>
                              updateBillingAddressField('firstName', event.target.value)
                            }
                            error={billingAddressErrors.firstName}
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                            required
                            nativeRequired
                            ref={setCheckoutFieldRef('billing', 'firstName')}
                          />
                        </div>
                        <div>
                          <Input
                            label="Last Name"
                            value={billingAddress.lastName}
                            onChange={(event) =>
                              updateBillingAddressField('lastName', event.target.value)
                            }
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                          />
                        </div>
                        <div>
                          <PhoneInput
                            label="Phone"
                            value={billingFullPhoneNumber}
                            onChange={updateBillingPhoneField}
                            placeholder="Enter phone number with country code"
                            defaultCountry={getCountryIso2(billingAddress.country) ?? 'in'}
                            country={getCountryIso2(billingAddress.country) ?? 'in'}
                            error={billingAddressErrors.phone}
                            className="!rounded-md"
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            required
                            ref={setCheckoutFieldRef('billing', 'phone')}
                          />
                        </div>
                        <div>
                          <Input
                            label="Email"
                            type="email"
                            value={billingAddress.email}
                            onChange={(event) =>
                              updateBillingAddressField('email', event.target.value)
                            }
                            error={billingAddressErrors.email}
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                            required
                            nativeRequired
                            ref={setCheckoutFieldRef('billing', 'email')}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Input
                            label="Company"
                            value={billingAddress.company}
                            onChange={(event) =>
                              updateBillingAddressField('company', event.target.value)
                            }
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Input
                            label="Address Line 1"
                            value={billingAddress.address1}
                            onChange={(event) =>
                              updateBillingAddressField('address1', event.target.value)
                            }
                            error={billingAddressErrors.address1}
                            labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                            className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                            required
                            nativeRequired
                            ref={setCheckoutFieldRef('billing', 'address1')}
                          />
                        </div>
                        <Input
                          label="Postal Code"
                          value={billingAddress.postcode}
                          onChange={(event) => {
                            const normalizedPostalCode = event.target.value.toUpperCase();
                            updateBillingAddressField('postcode', normalizedPostalCode);
                            queuePostalLookup('billing', {
                              ...billingAddress,
                              postcode: normalizedPostalCode,
                            });
                          }}
                          onBlur={(event) => {
                            const normalizedPostalCode = event.target.value.trim().toUpperCase();
                            updateBillingAddressField('postcode', normalizedPostalCode);
                            queuePostalLookup(
                              'billing',
                              {
                                ...billingAddress,
                                postcode: normalizedPostalCode,
                              },
                              true
                            );
                          }}
                          error={billingAddressErrors.postcode}
                          labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                          className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                          required
                          nativeRequired
                          ref={setCheckoutFieldRef('billing', 'postcode')}
                          suffix={
                            addressLookupLoading === 'billing' ? (
                              <Loader2 className="h-4 w-4 animate-spin text-[#657084]" />
                            ) : undefined
                          }
                        />
                        <Input
                          label="City"
                          value={billingAddress.city}
                          onChange={(event) =>
                            updateBillingAddressField('city', event.target.value)
                          }
                          error={billingAddressErrors.city}
                          labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                          className="!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f] focus-visible:!border-[#2a66a0]"
                          required
                          nativeRequired
                          ref={setCheckoutFieldRef('billing', 'city')}
                        />
                        <Input
                          label="State"
                          value={billingAddress.state}
                          readOnly
                          error={billingAddressErrors.state}
                          labelClassName="!mb-1.5 !block !text-xs !font-semibold !text-[#223654]"
                          className="!rounded-md !border-[#d7dfed] !bg-[#f5f7fb] !px-3 !py-2 !text-sm !text-[#324a6f]"
                          required
                          nativeRequired
                          ref={setCheckoutFieldRef('billing', 'state')}
                        />
                        <div className="space-y-1.5">
                          <label
                            className={cn(
                              'mb-1.5 block text-xs font-semibold text-[#223654]',
                              billingAddressErrors.country && 'text-destructive'
                            )}
                          >
                            Country <span className="text-destructive">*</span>
                          </label>
                          <Select
                            value={billingAddress.country || undefined}
                            onValueChange={(value) => {
                              updateBillingCountryField(value);
                              if (billingAddress.postcode.trim()) {
                                queuePostalLookup('billing', {
                                  ...billingAddress,
                                  country: value,
                                  countryCode:
                                    COUNTRY_DIAL_CODE_BY_NAME[value] ?? billingAddress.countryCode,
                                });
                              }
                            }}
                          >
                            <SelectTrigger
                              ref={setCheckoutFieldRef('billing', 'country')}
                              className={cn(
                                '!rounded-md !border-[#d7dfed] !bg-white !px-3 !py-2 !text-sm !text-[#324a6f]',
                                billingAddressErrors.country && '!border-destructive'
                              )}
                            >
                              <SelectValue placeholder="Select country" />
                            </SelectTrigger>
                            <SelectContent>
                              {COUNTRY_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {billingAddressErrors.country ? (
                            <p className="text-destructive mt-1 flex items-center gap-1 text-xs font-semibold">
                              <Info className="h-3.5 w-3.5" />
                              {billingAddressErrors.country}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-sm font-semibold text-[#223654]">
                Order Note (Optional)
              </label>
              <textarea
                value={orderNote}
                onChange={(event) => setOrderNote(event.target.value)}
                placeholder="Write a note for your order..."
                className="h-[120px] w-full resize-none rounded-md border border-[#d7dfed] bg-white p-4 text-xs text-[#324a6f] outline-none focus:border-[#2a66a0] md:text-sm"
              />
            </div>
          </div>

          <div className="space-y-4 xl:sticky xl:top-16 xl:self-start">
            <aside className="h-fit rounded-[10px] border border-[#d7dfed] bg-white p-3 sm:p-4">
              {/* No bottom border here: the Total / COD-token / payable blocks below each
                  draw their own top divider, and having both produced a double rule. */}
              <div className="space-y-1 pb-1 text-xs text-[#4a5f7f] md:text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>Subtotal</span>
                  <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                    {formatCurrency(subtotalValue, cartCurrency)}
                  </span>
                </div>
                {discountValue > 0 ? (
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      Discount
                      {quote?.coupon?.applied ? ` (${quote.coupon.code})` : ''}
                    </span>
                    <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                      - {formatCurrency(discountValue, cartCurrency)}
                    </span>
                  </div>
                ) : null}
                {bacsDiscountValue > 0 ? (
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex flex-col">
                      <span>NEFT / RTGS Discount ({bacsDiscountPercentage.toFixed(2)}%)</span>
                      <span className="mt-0.5 text-[10px] text-[#7e8795]">
                        Applies only on items
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                      - {formatCurrency(bacsDiscountValue, cartCurrency)}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <span>Shipping charge</span>
                  <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                    {formatCurrency(shippingValue, cartCurrency)}
                  </span>
                </div>
                {quote?.freeShippingRemaining !== null &&
                quote?.freeShippingRemaining !== undefined ? (
                  (toPriceNumber(quote.freeShippingRemaining) ?? 0) > 0 ? (
                    <div className="mt-1 mb-1 flex justify-end">
                      <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                        Add{' '}
                        {formatCurrency(
                          toPriceNumber(quote.freeShippingRemaining) ?? 0,
                          cartCurrency
                        )}{' '}
                        more for free shipping
                      </span>
                    </div>
                  ) : shippingValue === 0 ? (
                    <div className="mt-1 mb-1 flex justify-end">
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Free shipping unlocked!
                      </span>
                    </div>
                  ) : null
                ) : null}
                {hasCodCharge ? (
                  <div className="flex items-center justify-between gap-2">
                    <span>COD Charge</span>
                    <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                      {formatCurrency(codChargeValue ?? 0, cartCurrency)}
                    </span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span>GST</span>
                    {gstBreakdownRows.length ? (
                      <button
                        type="button"
                        onClick={() => setIsGstBreakdownOpen((previous) => !previous)}
                        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#c7d4e6] text-[#5a6d88] transition hover:border-[#2a66a0] hover:text-[#2a66a0]"
                        aria-label={
                          isGstBreakdownOpen
                            ? 'Hide GST bifurcation details'
                            : 'Show GST bifurcation details'
                        }
                        aria-expanded={isGstBreakdownOpen}
                      >
                        <Info className="h-3 w-3" />
                      </button>
                    ) : null}
                  </span>
                  <span className="text-xs font-semibold text-[#2f3f59] md:text-sm">
                    {formatCurrency(taxValue, cartCurrency)}
                  </span>
                </div>
                {gstBreakdownRows.length && isGstBreakdownOpen ? (
                  <div className="space-y-1 pl-3 text-[11px] text-[#5a6d88] md:text-xs">
                    {gstBreakdownRows.map((row) => (
                      <div key={row.rate} className="flex items-center justify-between gap-2">
                        <span>{row.label}</span>
                        <span className="font-medium text-[#435a7d]">
                          {formatCurrency(row.amount, cartCurrency)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {quoteError ? (
                  <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-medium text-amber-800">
                    {quoteError}
                  </div>
                ) : null}
                {quote?.coupon && !quote.coupon.applied ? (
                  <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-medium text-amber-800">
                    Coupon {quote.coupon.code} is not applied
                    {quote.coupon.reason ? `: ${quote.coupon.reason}` : '.'}
                  </div>
                ) : null}
                {quote?.shippingUnavailableReason ? (
                  <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-medium text-amber-800">
                    {quote.shippingUnavailableReason}
                  </div>
                ) : null}
                {quote?.shippingOptionChangedReason ? (
                  <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-medium text-amber-800">
                    {quote.shippingOptionChangedReason}
                  </div>
                ) : null}
              </div>

              {totalSummarySection}
              {codTokenSummarySection}
              {payableAmountSummarySection}

              <div className="mt-5 rounded-full border border-[#ced9e8] bg-[#f8fbff] p-1">
                <div className="flex items-center gap-2">
                  <TicketPercent size={18} className="ml-3 shrink-0 text-[#2b6ca9]" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    placeholder={cart.coupon?.code ? `Applied: ${cart.coupon.code}` : 'Coupon code'}
                    className="flex-1 bg-transparent text-xs text-[#2f4667] outline-none placeholder:text-[#6f8199] md:text-sm"
                  />
                  <Button
                    type="button"
                    size="xs"
                    className="rounded-full"
                    disabled={applyCartCouponMutation.isPending || !couponCode.trim()}
                    onClick={() => {
                      void handleApplyCoupon();
                    }}
                  >
                    {applyCartCouponMutation.isPending ? 'APPLYING' : 'APPLY'}
                  </Button>
                </div>
              </div>

              {cart.coupon ? (
                <div className="mt-3 rounded-[10px] border border-[#d7e5f5] bg-[#f5f9ff] px-3 py-3 text-xs text-[#24548b] md:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Applied coupon: {cart.coupon.code}</p>
                      <p className="mt-1">
                        Discount: {formatCurrency(discountValue, cartCurrency)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={removeCartCouponMutation.isPending}
                      onClick={() => {
                        void handleRemoveCoupon();
                      }}
                    >
                      {removeCartCouponMutation.isPending ? 'Removing...' : 'Remove'}
                    </Button>
                  </div>
                </div>
              ) : null}

              {couponNotice ? (
                <div
                  className={`mt-3 rounded-md border px-3 py-2 text-sm ${
                    couponNotice.tone === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {couponNotice.message}
                </div>
              ) : null}

              {paymentMethodSection}

              {!hasCartCodTokenAmount ? totalSummarySection : null}

              {checkoutMessage ? (
                <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                  {checkoutMessage}
                </div>
              ) : null}

              {checkoutBlockerMessage ? (
                <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {checkoutBlockerMessage}
                </div>
              ) : null}

              <Button
                type="button"
                className="mt-3 hidden w-full md:inline-flex"
                disabled={isCheckoutPending || !canProceedToCheckout}
                onClick={() => {
                  void handleProceedToCheckout();
                }}
              >
                {isCheckoutPending ? 'Processing...' : 'Proceed to Checkout'}
              </Button>
            </aside>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {SERVICE_HIGHLIGHTS.map((highlight) => (
                <div key={highlight.title} className="flex flex-col items-center text-center">
                  <span className="border-border text-primary inline-flex h-10 w-10 items-center justify-center rounded-full border bg-white">
                    <highlight.icon size={18} />
                  </span>
                  <p className="mt-2 text-xs text-[#4f617d]">{highlight.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="fixed right-0 bottom-16 left-0 z-[60] border-t border-[#d7dfed] bg-white/95 p-3 backdrop-blur md:hidden">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2">
          <div className="w-full">
            {checkoutBlockerMessage ? (
              <div className="mb-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {checkoutBlockerMessage}
              </div>
            ) : null}
            <Button
              type="button"
              className="w-full"
              disabled={isCheckoutPending || !canProceedToCheckout}
              onClick={() => {
                void handleProceedToCheckout();
              }}
            >
              {isCheckoutPending ? 'Processing...' : 'Proceed to Checkout'}
            </Button>
          </div>
        </div>
      </div>

      <AddressFormDrawer
        isOpen={isAddressDrawerOpen}
        addressToEdit={addressToEdit}
        onClose={() => setIsAddressDrawerOpen(false)}
        user={user}
      />
    </section>
  );
};

export default Cart;
