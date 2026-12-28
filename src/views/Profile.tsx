'use client';

import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import HomeLayout from '@/Layout/HomeLayout';
import AddressesPanel from '@/components/profile/AddressesPanel';
import CouponsPanel from '@/components/profile/CouponsPanel';
import OrdersPanel from '@/components/profile/OrdersPanel';
import ProductQuestionsPanel from '@/components/profile/ProductQuestionsPanel';
import ProfileInfoPanel from '@/components/profile/ProfileInfoPanel';
import ProfileSidebar from '@/components/profile/ProfileSidebar';
import SimpleListPanel from '@/components/profile/SimpleListPanel';
import SupportPanel from '@/components/profile/SupportPanel';
import TrackOrderPanel from '@/components/profile/TrackOrderPanel';
import WishlistPanel from '@/components/profile/WishlistPanel';
import {
  COUNTRY_DIAL_CODE_BY_NAME,
  VALID_TABS,
  getPanelTitle,
  getSimplePanelRows,
} from '@/components/profile/profile.constants';
import type {
  AddressFieldErrors,
  AddressFormState,
  AddressNotice,
  FieldErrors,
  PhoneFieldMeta,
  ProfileFormState,
  Tab,
} from '@/components/profile/profile.types';
import {
  buildFullPhoneNumber,
  createAddressFormState,
  createAddressPayload,
  createInitialAddressFormState,
  createInitialFormState,
  formatAddressEnumLabel,
  splitFullPhoneNumber,
} from '@/components/profile/profile.utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EMAIL_REGEX, normalizeEmail, normalizeEmailInput } from '@/helpers/contact.helpers';
import { getCountryIso2, getCountryName } from '@/helpers/country.helpers';
import {
  getAddressErrorMessage,
  getAuthErrorMessage,
  handleApiError,
} from '@/helpers/error.helpers';
import { getFullPhoneNumberError } from '@/helpers/phone.helpers';
import { debounce } from '@/helpers/timing.helpers';
import {
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useMyAddressesQuery,
  useUpdateAddressMutation,
} from '@/hooks/useAddress.hooks';
import {
  useLogoutMutation,
  useSendChangeEmailOtpMutation,
  useSendChangePhoneOtpMutation,
  useVerifyChangeEmailMutation,
  useVerifyChangePhoneMutation,
} from '@/hooks/useAuth.hooks';
import { useLazyLocationLookupQuery } from '@/hooks/useLocation.hooks';
import { useMyOrdersQuery } from '@/hooks/useOrders.hooks';
import { useDeleteMyDetailsMutation, useUpdateMyDetailsMutation } from '@/hooks/useUser.hooks';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import type {
  AddressLocation,
  AddressPayload,
  AddressType,
  UserAddress,
} from '@/types/address.types';
import type { OrderStatus } from '@/types/order.types';

const isTab = (value: string | null): value is Tab => {
  return Boolean(value && VALID_TABS.includes(value as Tab));
};

// Orders per scroll batch, and the most the my-orders API returns in one call.
const ORDERS_BATCH = 20;
const ORDERS_MAX_LIMIT = 100;

const Profile: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);

  const activeTab = isTab(searchParams.get('tab')) ? (searchParams.get('tab') as Tab) : 'profile';
  const isAddressesTab = activeTab === 'addresses';
  const isOrdersTab = activeTab === 'orders';
  const isTrackTab = activeTab === 'track';
  const [ordersPage, setOrdersPage] = React.useState(1);
  const [ordersStatus, setOrdersStatus] = React.useState<OrderStatus | 'all'>('all');
  const addressesQuery = useMyAddressesQuery(isAddressesTab && Boolean(user));
  // My Orders loads on scroll: always page 1 with a limit that grows a batch at a time, so
  // every refetch (after cancel, refresh, ...) returns the whole visible list fresh.
  // ponytail: capped by the API's max limit (100 orders); page-accumulate if customers exceed it.
  // Track Order picks from a dropdown of every order (most recent 100), unfiltered.
  const ordersLimit = isOrdersTab
    ? Math.min(ORDERS_BATCH * ordersPage, ORDERS_MAX_LIMIT)
    : ORDERS_MAX_LIMIT;
  const ordersQuery = useMyOrdersQuery(
    {
      page: 1,
      limit: ordersLimit,
      ...(isOrdersTab && ordersStatus !== 'all' ? { status: ordersStatus } : {}),
    },
    (isOrdersTab || isTrackTab) && Boolean(user)
  );
  const updateMyDetailsMutation = useUpdateMyDetailsMutation();
  const deleteMyDetailsMutation = useDeleteMyDetailsMutation();
  const logoutMutation = useLogoutMutation();
  const sendChangeEmailOtpMutation = useSendChangeEmailOtpMutation();
  const verifyChangeEmailMutation = useVerifyChangeEmailMutation();
  const sendChangePhoneOtpMutation = useSendChangePhoneOtpMutation();
  const verifyChangePhoneMutation = useVerifyChangePhoneMutation();
  const createAddressMutation = useCreateAddressMutation();
  const updateAddressMutation = useUpdateAddressMutation();
  const deleteAddressMutation = useDeleteAddressMutation();
  const [lookupLocation] = useLazyLocationLookupQuery();

  const [formState, setFormState] = React.useState<ProfileFormState>(() =>
    createInitialFormState(user)
  );
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({});
  const [addressFormState, setAddressFormState] = React.useState<AddressFormState>(() =>
    createInitialAddressFormState()
  );
  const [addressFieldErrors, setAddressFieldErrors] = React.useState<AddressFieldErrors>({});
  const [editingAddressId, setEditingAddressId] = React.useState<number | null>(null);
  const [addressNotice, setAddressNotice] = React.useState<AddressNotice | null>(null);
  const [isAddressDrawerOpen, setIsAddressDrawerOpen] = React.useState(false);
  const [postalLookupLoading, setPostalLookupLoading] = React.useState(false);
  const [profileNotice, setProfileNotice] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [emailChangeOtp, setEmailChangeOtp] = React.useState('');
  const [phoneChangeOtp, setPhoneChangeOtp] = React.useState('');
  const [emailChangeOtpSentTo, setEmailChangeOtpSentTo] = React.useState<string | null>(null);
  const [phoneChangeOtpSentTo, setPhoneChangeOtpSentTo] = React.useState<string | null>(null);
  const [isEmailChangedVerified, setIsEmailChangedVerified] = React.useState(false);
  const [isPhoneChangedVerified, setIsPhoneChangedVerified] = React.useState(false);
  const postalLookupAbortRef = React.useRef<{ abort?: () => void } | null>(null);
  const postalLookupSequenceRef = React.useRef(0);
  const [pendingAddressDelete, setPendingAddressDelete] = React.useState<{
    addressId: number;
    confirmationLabel: string;
  } | null>(null);

  const addresses = user ? (addressesQuery.data ?? []) : [];
  const orders = user ? (ordersQuery.data?.results ?? []) : [];
  const addressesLoading = addressesQuery.isLoading;
  const ordersLoading = ordersQuery.isLoading;
  const profileSaving = updateMyDetailsMutation.isPending;
  const deleteAccountPending = deleteMyDetailsMutation.isPending;
  const logoutPending = logoutMutation.isPending;
  const addressSubmitting = createAddressMutation.isPending || updateAddressMutation.isPending;
  const addressDeletingId =
    deleteAddressMutation.isPending && typeof deleteAddressMutation.variables === 'number'
      ? deleteAddressMutation.variables
      : null;
  const addressesError =
    isAddressesTab && !user
      ? 'Please sign in to manage your saved addresses.'
      : addressesQuery.error
        ? getAddressErrorMessage('load', addressesQuery.error)
        : null;
  const ordersError =
    (isOrdersTab || isTrackTab) && !user
      ? 'Please sign in to view your orders.'
      : ordersQuery.error
        ? handleApiError(ordersQuery.error).message
        : null;

  React.useEffect(() => {
    setFormState(createInitialFormState(user));
    setFieldErrors({});
    setEmailChangeOtp('');
    setPhoneChangeOtp('');
    setEmailChangeOtpSentTo(null);
    setPhoneChangeOtpSentTo(null);
    setIsEmailChangedVerified(false);
    setIsPhoneChangedVerified(false);
  }, [user]);

  React.useEffect(() => {
    if (editingAddressId !== null) {
      return;
    }

    setAddressFormState(createInitialAddressFormState());
    setAddressFieldErrors({});
  }, [editingAddressId, user]);

  // Start the scroll-loaded order list from the top whenever the tab changes.
  React.useEffect(() => {
    setOrdersPage(1);
  }, [activeTab]);

  const ordersTotal = ordersQuery.data?.totalResults ?? 0;
  const ordersHasMore =
    isOrdersTab && orders.length < ordersTotal && ordersLimit < ORDERS_MAX_LIMIT;
  const handleLoadMoreOrders = React.useCallback(() => {
    setOrdersPage((page) => page + 1);
  }, []);

  const setActiveTab = (tab: Tab) => {
    const nextParams = new URLSearchParams(searchParams);

    if (tab === 'profile') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', tab);
    }

    setSearchParams(nextParams, { replace: true });
  };

  const handleOrdersStatusChange = (status: OrderStatus | 'all') => {
    setOrdersStatus(status);
    setOrdersPage(1);
  };

  const updateField = (field: keyof ProfileFormState, value: string) => {
    const nextValue = field === 'email' ? normalizeEmailInput(value) : value;

    setFormState((current) => ({ ...current, [field]: nextValue }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setProfileNotice(null);
    if (field === 'email') {
      setEmailChangeOtp('');
      setEmailChangeOtpSentTo(null);
      setIsEmailChangedVerified(false);
    }
  };

  const handleProfilePhoneChange = (fullPhoneNumber: string, meta: PhoneFieldMeta) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);

    setFormState((current) => ({
      ...current,
      ...nextPhoneState,
    }));
    setFieldErrors((current) => ({
      ...current,
      phoneNumber: undefined,
    }));
    setProfileNotice(null);
    setPhoneChangeOtp('');
    setPhoneChangeOtpSentTo(null);
    setIsPhoneChangedVerified(false);
  };

  const updateAddressField = <TField extends keyof AddressFormState>(
    field: TField,
    value: AddressFormState[TField]
  ) => {
    setAddressFormState((current) => ({ ...current, [field]: value }));
    setAddressFieldErrors((current) => ({ ...current, [field]: undefined }));
    setAddressNotice(null);
  };

  const handleAddressFieldChange = (field: keyof AddressFormState, value: string) => {
    updateAddressField(field, value as AddressFormState[keyof AddressFormState]);
  };

  const handleAddressPhoneChange = (fullPhoneNumber: string, meta: PhoneFieldMeta) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);

    setAddressFormState((current) => ({
      ...current,
      fullPhoneNumber,
      country: meta.country?.name || current.country,
      ...nextPhoneState,
    }));
    setAddressFieldErrors((current) => ({
      ...current,
      countryCode: undefined,
      phoneNumber: undefined,
      country: undefined,
    }));
    setAddressNotice(null);
  };

  const buildAddressCountryFields = React.useCallback(
    (current: AddressFormState, countryName: string) => {
      const mappedDialCode = COUNTRY_DIAL_CODE_BY_NAME[countryName];
      const nextCountryCode = mappedDialCode || current.countryCode;
      const normalizedPhoneNumber = current.phoneNumber.replace(/\D/g, '');
      const normalizedLocalPhoneNumber = nextCountryCode
        ? normalizedPhoneNumber.replace(/^0+/, '')
        : normalizedPhoneNumber;
      const nextFullPhoneNumber = nextCountryCode
        ? `${nextCountryCode}${normalizedLocalPhoneNumber}`
        : normalizedLocalPhoneNumber;

      return {
        country: countryName,
        countryCode: nextCountryCode,
        phoneNumber: normalizedLocalPhoneNumber,
        fullPhoneNumber: nextFullPhoneNumber,
      };
    },
    []
  );

  const runPostalLookup = React.useCallback(
    async (postalCode: string, countryName: string, sequenceId: number) => {
      const selectedCountryCode = getCountryIso2(countryName);

      setAddressFieldErrors((current) => ({
        ...current,
        zip: undefined,
      }));
      postalLookupAbortRef.current?.abort?.();
      const request = lookupLocation({
        postalCode,
        ...(selectedCountryCode ? { countryCode: selectedCountryCode } : {}),
      });
      postalLookupAbortRef.current = request;

      try {
        const location = await request.unwrap();

        if (postalLookupSequenceRef.current !== sequenceId) {
          return;
        }

        if (!location.city && !location.state && !location.countryCode) {
          setAddressFieldErrors((current) => ({
            ...current,
            zip: 'Could not find location details for this postal code.',
          }));
          return;
        }

        const resolvedCountryName =
          getCountryName(location.countryCode) ?? getCountryName(location.country) ?? undefined;

        setAddressFormState((current) => ({
          ...current,
          ...(resolvedCountryName ? buildAddressCountryFields(current, resolvedCountryName) : {}),
          zip: postalCode,
          city: location.city?.trim() || current.city,
          state: location.state?.trim() || current.state,
        }));
        setAddressFieldErrors((current) => ({
          ...current,
          zip: undefined,
          city: undefined,
          state: undefined,
          country: undefined,
          countryCode: undefined,
        }));
      } catch (error) {
        if ((error as { name?: string }).name === 'AbortError') {
          return;
        }

        if (postalLookupSequenceRef.current !== sequenceId) {
          return;
        }

        setAddressFieldErrors((current) => ({
          ...current,
          zip: 'Unable to fetch postal code details right now.',
        }));
      } finally {
        if (postalLookupAbortRef.current === request) {
          postalLookupAbortRef.current = null;
        }

        if (postalLookupSequenceRef.current === sequenceId) {
          setPostalLookupLoading(false);
        }
      }
    },
    [buildAddressCountryFields, lookupLocation]
  );

  const debouncedPostalLookup = React.useMemo(
    () => debounce(runPostalLookup, 450),
    [runPostalLookup]
  );

  const cancelPostalLookup = React.useCallback(() => {
    postalLookupSequenceRef.current += 1;
    debouncedPostalLookup.cancel();
    postalLookupAbortRef.current?.abort?.();
    postalLookupAbortRef.current = null;
    setPostalLookupLoading(false);
  }, [debouncedPostalLookup]);

  React.useEffect(() => {
    return () => {
      cancelPostalLookup();
    };
  }, [cancelPostalLookup]);

  const queuePostalLookup = React.useCallback(
    (postalCode: string, countryName: string, immediate: boolean = false) => {
      const normalizedPostalCode = postalCode.trim().toUpperCase();

      if (normalizedPostalCode.length < 3) {
        cancelPostalLookup();
        return;
      }

      const sequenceId = postalLookupSequenceRef.current + 1;
      postalLookupSequenceRef.current = sequenceId;
      setPostalLookupLoading(true);

      if (immediate) {
        debouncedPostalLookup.flush(normalizedPostalCode, countryName, sequenceId);
        return;
      }

      debouncedPostalLookup(normalizedPostalCode, countryName, sequenceId);
    },
    [cancelPostalLookup, debouncedPostalLookup]
  );

  const handleAddressCountryChange = (countryName: string) => {
    setAddressFormState((current) => {
      return {
        ...current,
        ...buildAddressCountryFields(current, countryName),
      };
    });
    setAddressFieldErrors((current) => ({
      ...current,
      country: undefined,
      countryCode: undefined,
      phoneNumber: undefined,
    }));
    setAddressNotice(null);

    if (addressFormState.zip.trim().length >= 3) {
      queuePostalLookup(addressFormState.zip, countryName, true);
    }
  };

  const handleAddressZipChange = (postalCode: string) => {
    updateAddressField('zip', postalCode);
    queuePostalLookup(postalCode, addressFormState.country);
  };

  const resetAddressForm = React.useCallback(
    (clearNotice: boolean = true) => {
      setEditingAddressId(null);
      setAddressFormState(createInitialAddressFormState());
      setAddressFieldErrors({});
      cancelPostalLookup();

      if (clearNotice) {
        setAddressNotice(null);
      }
    },
    [cancelPostalLookup]
  );

  const validateAddressForm = (): boolean => {
    const nextErrors: AddressFieldErrors = {};
    const payload = createAddressPayload(addressFormState);
    const phoneError = getFullPhoneNumberError(
      buildFullPhoneNumber(payload.countryCode, payload.phoneNumber)
    );

    if (!payload.name) {
      nextErrors.name = 'First name is required.';
    }

    if (phoneError) {
      nextErrors.phoneNumber = phoneError;
    }

    if (!payload.countryCode && !nextErrors.phoneNumber) {
      nextErrors.phoneNumber = 'Country code is required.';
    }

    if (!payload.address) {
      nextErrors.address = 'Address is required.';
    }

    if (!payload.city) {
      nextErrors.city = 'City is required.';
    }

    if (!payload.state) {
      nextErrors.state = 'State is required.';
    }

    if (!payload.zip) {
      nextErrors.zip = 'ZIP / postal code is required.';
    }

    if (!payload.country) {
      nextErrors.country = 'Country is required.';
    }

    if (!['shipping', 'billing'].includes(payload.addressType)) {
      nextErrors.addressType = 'Select a valid address type.';
    }

    if (!['home', 'office', 'permanent'].includes(payload.addressLocation)) {
      nextErrors.addressLocation = 'Select a valid address location.';
    }

    setAddressFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleAddressZipBlur = (postalCode: string) => {
    queuePostalLookup(postalCode, addressFormState.country, true);
  };

  const validateForm = (): boolean => {
    const nextErrors: FieldErrors = {};
    const firstName = formState.firstName.trim();
    const lastName = formState.lastName.trim();
    const email = normalizeEmail(formState.email);
    const phoneError = getFullPhoneNumberError(
      buildFullPhoneNumber(formState.countryCode, formState.phoneNumber)
    );

    if (!firstName) {
      nextErrors.firstName = 'First name is required.';
    }

    if (!lastName) {
      nextErrors.lastName = 'Last name is required.';
    }

    if (phoneError) {
      nextErrors.phoneNumber = phoneError;
    }

    if (!email) {
      nextErrors.email = 'Email is required.';
    } else if (!EMAIL_REGEX.test(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (formState.newPassword && formState.newPassword.length < 8) {
      nextErrors.newPassword = 'Use at least 8 characters.';
    }

    if (formState.confirmPassword && !formState.newPassword) {
      nextErrors.newPassword = 'Enter a new password first.';
    }

    if (formState.newPassword !== formState.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const getEmailChangeState = () => {
    const currentEmail = normalizeEmail(user?.email);
    const nextEmail = normalizeEmail(formState.email);
    const changed = Boolean(nextEmail) && nextEmail !== currentEmail;
    return { changed, nextEmail };
  };

  const getPhoneChangeState = () => {
    const currentPhone = buildFullPhoneNumber(
      user?.countryCode ?? '',
      user?.phoneNumber != null ? String(user.phoneNumber) : ''
    );
    const nextPhone = buildFullPhoneNumber(formState.countryCode, formState.phoneNumber);
    const changed = Boolean(formState.phoneNumber.trim()) && nextPhone !== currentPhone;
    return { changed, nextPhone };
  };

  const handleSendEmailChangeOtp = async () => {
    if (!user) {
      return;
    }

    const { changed, nextEmail } = getEmailChangeState();
    if (!changed) {
      setProfileNotice({
        tone: 'error',
        message: 'Change email first, then request OTP.',
      });
      return;
    }
    if (!EMAIL_REGEX.test(nextEmail)) {
      setProfileNotice({
        tone: 'error',
        message: 'Enter a valid email address.',
      });
      return;
    }

    try {
      const response = await sendChangeEmailOtpMutation.mutateAsync({ email: nextEmail });
      setEmailChangeOtpSentTo(nextEmail);
      setIsEmailChangedVerified(false);
      setProfileNotice({
        tone: 'success',
        message: response.message || 'OTP sent to your new email.',
      });
    } catch (error) {
      setProfileNotice({
        tone: 'error',
        message: getAuthErrorMessage('sendChangeEmailOtp', error),
      });
    }
  };

  const handleVerifyEmailChangeOtp = async () => {
    const { changed, nextEmail } = getEmailChangeState();
    const otp = emailChangeOtp.trim();
    if (!changed) {
      setProfileNotice({
        tone: 'error',
        message: 'Change email first, then verify OTP.',
      });
      return;
    }
    if (!EMAIL_REGEX.test(nextEmail)) {
      setProfileNotice({
        tone: 'error',
        message: 'Enter a valid email address.',
      });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setProfileNotice({
        tone: 'error',
        message: 'Enter a valid 6-digit email OTP.',
      });
      return;
    }

    try {
      await verifyChangeEmailMutation.mutateAsync({
        email: nextEmail,
        otp: Number(otp),
      });
      setIsEmailChangedVerified(true);
      setProfileNotice({
        tone: 'success',
        message: 'Email verified successfully.',
      });
    } catch (error) {
      setProfileNotice({
        tone: 'error',
        message: getAuthErrorMessage('verifyChangeEmail', error),
      });
    }
  };

  const handleSendPhoneChangeOtp = async () => {
    const { changed, nextPhone } = getPhoneChangeState();
    const phoneError = getFullPhoneNumberError(nextPhone);

    if (!changed) {
      setProfileNotice({
        tone: 'error',
        message: 'Change phone number first, then request OTP.',
      });
      return;
    }
    if (phoneError) {
      setProfileNotice({
        tone: 'error',
        message: phoneError,
      });
      return;
    }

    try {
      const response = await sendChangePhoneOtpMutation.mutateAsync({ fullPhoneNumber: nextPhone });
      setPhoneChangeOtpSentTo(nextPhone);
      setIsPhoneChangedVerified(false);
      setProfileNotice({
        tone: 'success',
        message: response.message || 'OTP sent to your new phone number.',
      });
    } catch (error) {
      setProfileNotice({
        tone: 'error',
        message: getAuthErrorMessage('sendChangePhoneOtp', error),
      });
    }
  };

  const handleVerifyPhoneChangeOtp = async () => {
    const { changed, nextPhone } = getPhoneChangeState();
    const phoneError = getFullPhoneNumberError(nextPhone);
    const otp = phoneChangeOtp.trim();
    if (!changed) {
      setProfileNotice({
        tone: 'error',
        message: 'Change phone number first, then verify OTP.',
      });
      return;
    }
    if (phoneError) {
      setProfileNotice({
        tone: 'error',
        message: phoneError,
      });
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setProfileNotice({
        tone: 'error',
        message: 'Enter a valid 6-digit phone OTP.',
      });
      return;
    }

    try {
      await verifyChangePhoneMutation.mutateAsync({
        fullPhoneNumber: nextPhone,
        otp: Number(otp),
      });
      setIsPhoneChangedVerified(true);
      setProfileNotice({
        tone: 'success',
        message: 'Phone number verified successfully.',
      });
    } catch (error) {
      setProfileNotice({
        tone: 'error',
        message: getAuthErrorMessage('verifyChangePhone', error),
      });
    }
  };

  const startEditingAddress = (address: UserAddress) => {
    setEditingAddressId(address.id);
    setAddressFormState(createAddressFormState(address));
    setAddressFieldErrors({});
    setIsAddressDrawerOpen(true);
    setAddressNotice({
      tone: 'info',
      message: `Editing ${formatAddressEnumLabel(address.addressLocation)} address.`,
    });
  };

  const openAddAddressDrawer = () => {
    resetAddressForm(false);
    setIsAddressDrawerOpen(true);
  };

  const closeAddressDrawer = () => {
    setIsAddressDrawerOpen(false);
    if (editingAddressId !== null) {
      resetAddressForm(false);
    }
  };

  const handleAddressSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateAddressForm()) {
      return;
    }

    const payload = createAddressPayload(addressFormState);
    const validatedPayload: AddressPayload = {
      ...payload,
      addressType: payload.addressType as AddressType,
      addressLocation: payload.addressLocation as AddressLocation,
    };
    setAddressNotice(null);

    try {
      if (editingAddressId === null) {
        await createAddressMutation.mutateAsync(validatedPayload);
      } else {
        await updateAddressMutation.mutateAsync({
          addressId: editingAddressId,
          payload: validatedPayload,
        });
      }

      resetAddressForm(false);
      setAddressNotice({
        tone: 'success',
        message:
          editingAddressId === null
            ? 'Address added successfully.'
            : 'Address updated successfully.',
      });
      setIsAddressDrawerOpen(false);
    } catch (error: unknown) {
      setAddressNotice({
        tone: 'error',
        message: getAddressErrorMessage(editingAddressId === null ? 'create' : 'update', error),
      });
    }
  };

  const requestDeleteAddress = (addressId: number) => {
    const addressToDelete = addresses.find((address) => address.id === addressId);
    const confirmationLabel = addressToDelete
      ? `${formatAddressEnumLabel(addressToDelete.addressLocation)} address`
      : 'this address';

    setPendingAddressDelete({
      addressId,
      confirmationLabel,
    });
  };

  const handleDeleteAddress = async () => {
    if (!pendingAddressDelete) {
      return;
    }

    const { addressId } = pendingAddressDelete;
    setAddressNotice(null);

    try {
      await deleteAddressMutation.mutateAsync(addressId);

      if (editingAddressId === addressId) {
        resetAddressForm();
      }

      setAddressNotice({
        tone: 'success',
        message: 'Address deleted successfully.',
      });
      setPendingAddressDelete(null);
    } catch (error: unknown) {
      setAddressNotice({
        tone: 'error',
        message: getAddressErrorMessage('delete', error),
      });
      setPendingAddressDelete(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) {
      setProfileNotice({
        tone: 'error',
        message: 'Please sign in to update your profile.',
      });
      return;
    }

    if (!validateForm()) {
      return;
    }

    const payload: {
      firstName?: string;
      lastName?: string;
      password?: string;
    } = {
      firstName: formState.firstName.trim(),
      lastName: formState.lastName.trim(),
    };

    if (formState.newPassword.trim()) {
      payload.password = formState.newPassword.trim();
    }

    setProfileNotice(null);

    try {
      const { changed: emailChanged, nextEmail } = getEmailChangeState();
      const { changed: phoneChanged, nextPhone } = getPhoneChangeState();
      const hasProfileFieldsToUpdate =
        payload.firstName !== user.firstName ||
        payload.lastName !== user.lastName ||
        Boolean(payload.password);

      if (emailChanged && !isEmailChangedVerified) {
        throw new Error(
          emailChangeOtpSentTo === nextEmail
            ? 'Verify email OTP before saving profile.'
            : 'Send and verify email OTP before saving profile.'
        );
      }

      if (phoneChanged && !isPhoneChangedVerified) {
        throw new Error(
          phoneChangeOtpSentTo === nextPhone
            ? 'Verify phone OTP before saving profile.'
            : 'Send and verify phone OTP before saving profile.'
        );
      }

      const updatedUser = hasProfileFieldsToUpdate
        ? await updateMyDetailsMutation.mutateAsync(payload)
        : user;

      setFormState((current) => ({
        ...current,
        firstName: updatedUser.firstName ?? current.firstName,
        lastName: updatedUser.lastName ?? current.lastName,
        phoneNumber:
          updatedUser.phoneNumber != null ? String(updatedUser.phoneNumber) : current.phoneNumber,
        countryCode: updatedUser.countryCode ?? current.countryCode,
        email: normalizeEmail(updatedUser.email ?? current.email),
        newPassword: '',
        confirmPassword: '',
      }));
      setProfileNotice({
        tone: 'success',
        message: payload.password
          ? 'Password updated successfully.'
          : 'Profile updated successfully.',
      });
    } catch (error: unknown) {
      const parsedError =
        error instanceof Error && error.message
          ? { message: error.message }
          : handleApiError(error);
      setProfileNotice({
        tone: 'error',
        message: parsedError.message || 'Unable to update your profile right now.',
      });
    }
  };

  const handleLogout = async () => {
    setProfileNotice(null);

    try {
      await logoutMutation.mutateAsync(undefined);
      navigate('/auth?method=login', { replace: true });
    } catch (error: unknown) {
      setProfileNotice({
        tone: 'error',
        message: getAuthErrorMessage('logout', error),
      });
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Move your account to the recycle bin?')) {
      return;
    }

    setProfileNotice(null);

    try {
      await deleteMyDetailsMutation.mutateAsync(undefined);
      navigate('/auth?method=login', { replace: true });
    } catch (error: unknown) {
      const parsedError = handleApiError(error);
      setProfileNotice({
        tone: 'error',
        message: parsedError.message || 'Unable to move your account to the recycle bin right now.',
      });
    }
  };

  const displayName = `${formState.firstName} ${formState.lastName}`.trim();
  const emailIsInvalid =
    Boolean(fieldErrors.email) || !EMAIL_REGEX.test(normalizeEmail(formState.email));

  return (
    <HomeLayout>
      <div className="min-h-[calc(100vh-140px)] bg-[#eef0f6] px-3 py-4 sm:px-4 sm:py-4 md:px-5 md:py-5">
        <div className="mx-auto w-full max-w-7xl">
          <div className="grid gap-2 sm:gap-3 xl:grid-cols-[280px_minmax(0,1040px)]">
            <ProfileSidebar activeTab={activeTab} onTabSelect={setActiveTab} />

            <main className="min-w-0 xl:max-w-[1040px]">
              {activeTab === 'profile' ? (
                <ProfileInfoPanel
                  formState={formState}
                  fieldErrors={fieldErrors}
                  user={user}
                  displayName={displayName}
                  emailIsInvalid={emailIsInvalid}
                  profileNotice={profileNotice}
                  isProfileSaving={profileSaving}
                  isLogoutPending={logoutPending}
                  isDeleteAccountPending={deleteAccountPending}
                  emailChangeOtp={emailChangeOtp}
                  phoneChangeOtp={phoneChangeOtp}
                  isEmailChangeOtpSent={Boolean(emailChangeOtpSentTo)}
                  isPhoneChangeOtpSent={Boolean(phoneChangeOtpSentTo)}
                  isSendingEmailChangeOtp={sendChangeEmailOtpMutation.isPending}
                  isSendingPhoneChangeOtp={sendChangePhoneOtpMutation.isPending}
                  isVerifyingEmailChangeOtp={verifyChangeEmailMutation.isPending}
                  isVerifyingPhoneChangeOtp={verifyChangePhoneMutation.isPending}
                  onFieldChange={updateField}
                  onPhoneChange={handleProfilePhoneChange}
                  onEmailChangeOtpChange={setEmailChangeOtp}
                  onPhoneChangeOtpChange={setPhoneChangeOtp}
                  onSendEmailChangeOtp={() => void handleSendEmailChangeOtp()}
                  onSendPhoneChangeOtp={() => void handleSendPhoneChangeOtp()}
                  onVerifyEmailChangeOtp={() => void handleVerifyEmailChangeOtp()}
                  onVerifyPhoneChangeOtp={() => void handleVerifyPhoneChangeOtp()}
                  onLogout={() => void handleLogout()}
                  onDeleteAccount={() => void handleDeleteAccount()}
                  onSubmit={handleSubmit}
                />
              ) : activeTab === 'orders' ? (
                <OrdersPanel
                  orders={orders}
                  selectedStatus={ordersStatus}
                  totalResults={ordersTotal}
                  isLoading={ordersLoading}
                  hasMore={ordersHasMore}
                  isFetchingMore={ordersQuery.isFetching && ordersPage > 1}
                  errorMessage={ordersError}
                  onLoadMore={handleLoadMoreOrders}
                  onRefresh={() => {
                    void ordersQuery.refetch();
                  }}
                  onStatusChange={handleOrdersStatusChange}
                />
              ) : activeTab === 'addresses' ? (
                <AddressesPanel
                  user={user}
                  isAddressDrawerOpen={isAddressDrawerOpen}
                  editingAddressId={editingAddressId}
                  addressFormState={addressFormState}
                  addressFieldErrors={addressFieldErrors}
                  addressNotice={addressNotice}
                  addressesError={addressesError}
                  addresses={addresses}
                  addressesLoading={addressesLoading}
                  addressSubmitting={addressSubmitting}
                  addressDeletingId={addressDeletingId}
                  postalLookupLoading={postalLookupLoading}
                  onAddressFieldChange={handleAddressFieldChange}
                  onAddressCountryChange={handleAddressCountryChange}
                  onAddressPhoneChange={handleAddressPhoneChange}
                  onAddressZipChange={handleAddressZipChange}
                  onAddressZipBlur={(postalCode) => {
                    handleAddressZipBlur(postalCode);
                  }}
                  onAddressSubmit={handleAddressSubmit}
                  onResetAddressForm={() => resetAddressForm()}
                  onOpenAddAddressDrawer={openAddAddressDrawer}
                  onCloseAddressDrawer={closeAddressDrawer}
                  onStartEditingAddress={startEditingAddress}
                  onDeleteAddress={requestDeleteAddress}
                />
              ) : activeTab === 'track' ? (
                <TrackOrderPanel
                  orders={orders}
                  isLoading={ordersLoading}
                  errorMessage={ordersError}
                  onRefresh={() => {
                    void ordersQuery.refetch();
                  }}
                />
              ) : activeTab === 'wishlist' ? (
                <WishlistPanel isAuthenticated={Boolean(user)} />
              ) : activeTab === 'questions' ? (
                <ProductQuestionsPanel isAuthenticated={Boolean(user)} />
              ) : activeTab === 'support' ? (
                <SupportPanel
                  user={user}
                  profileEmail={formState.email}
                  profileCountryCode={formState.countryCode}
                  profilePhoneNumber={formState.phoneNumber}
                />
              ) : activeTab === 'coupons' ? (
                <CouponsPanel isAuthenticated={Boolean(user)} />
              ) : (
                <SimpleListPanel
                  title={getPanelTitle(activeTab)}
                  rows={getSimplePanelRows(activeTab)}
                />
              )}
            </main>
          </div>
        </div>
      </div>
      <AlertDialog
        open={pendingAddressDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteAddressMutation.isPending) {
            setPendingAddressDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete address?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAddressDelete
                ? `Delete ${pendingAddressDelete.confirmationLabel}? This action cannot be undone.`
                : 'This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteAddressMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteAddress();
              }}
              disabled={deleteAddressMutation.isPending}
            >
              {deleteAddressMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </HomeLayout>
  );
};

export default Profile;
