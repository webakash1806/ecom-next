import React from 'react';

import { Info, Loader2 } from 'lucide-react';

import CountrySelect from '@/components/CountrySelect';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PhoneInput } from '@/components/ui/phone-input';
import { getAddressFields } from '@/helpers/address-fields.helpers';
import {
  COUNTRY_DIAL_CODE_BY_NAME,
  getCountryIso2,
  getCountryName,
  getPhoneCountryIso2,
} from '@/helpers/country.helpers';
import { getAddressErrorMessage } from '@/helpers/error.helpers';
import { getFullPhoneNumberError } from '@/helpers/phone.helpers';
import { debounce } from '@/helpers/timing.helpers';
import { useCreateAddressMutation, useUpdateAddressMutation } from '@/hooks/useAddress.hooks';
import { useLazyLocationLookupQuery } from '@/hooks/useLocation.hooks';
import { cn } from '@/lib/utils';
import type { AddressLocation, AddressPayload, AddressType } from '@/types/address.types';

import { NoticeBanner, ProfileSelect, ProfileTextarea } from './ProfileFormControls';
import {
  ADDRESS_LOCATION_OPTIONS,
  ADDRESS_TYPE_OPTIONS,
  AUTH_LABEL_CLASSNAME,
} from './profile.constants';
import type {
  AddressFieldErrors,
  AddressFormState,
  AddressNotice,
  PhoneFieldMeta,
  UserAddress,
} from './profile.types';
import {
  buildFullPhoneNumber,
  createAddressFormState,
  createAddressPayload,
  createInitialAddressFormState,
  splitFullPhoneNumber,
} from './profile.utils';

interface AddressFormDrawerProps {
  isOpen: boolean;
  addressToEdit: UserAddress | null;
  onClose: () => void;
  onSaved?: (message: string) => void;
  user: unknown;
}

const AddressFormDrawer: React.FC<AddressFormDrawerProps> = ({
  isOpen,
  addressToEdit,
  onClose,
  onSaved,
  user,
}) => {
  const addressFormId = 'address-drawer-form';
  const [lookupLocation] = useLazyLocationLookupQuery();
  const createAddressMutation = useCreateAddressMutation();
  const updateAddressMutation = useUpdateAddressMutation();

  const [addressFormState, setAddressFormState] = React.useState<AddressFormState>(() =>
    createInitialAddressFormState()
  );
  const [addressFieldErrors, setAddressFieldErrors] = React.useState<AddressFieldErrors>({});
  const [addressNotice, setAddressNotice] = React.useState<AddressNotice | null>(null);
  const [postalLookupLoading, setPostalLookupLoading] = React.useState(false);
  const postalLookupAbortRef = React.useRef<{ abort?: () => void } | null>(null);
  const postalLookupSequenceRef = React.useRef(0);

  const addressFields = getAddressFields(addressFormState.country);
  const phoneCountry = getPhoneCountryIso2(addressFormState.countryCode, addressFormState.country);

  const updateAddressField = <TField extends keyof AddressFormState>(
    field: TField,
    value: AddressFormState[TField]
  ) => {
    setAddressFormState((current) => ({ ...current, [field]: value }));
    setAddressFieldErrors((current) => ({ ...current, [field]: undefined }));
    setAddressNotice(null);
  };

  const handleAddressFieldChange = (field: keyof AddressFormState, value: string) => {
    updateAddressField(field, value);
  };

  const handleAddressPhoneChange = (fullPhoneNumber: string, meta: PhoneFieldMeta) => {
    const nextPhoneState = splitFullPhoneNumber(fullPhoneNumber, meta.country?.dialCode);

    setAddressFormState((current) => ({
      ...current,
      fullPhoneNumber,
      ...nextPhoneState,
    }));
    setAddressFieldErrors((current) => ({
      ...current,
      countryCode: undefined,
      phoneNumber: undefined,
    }));
    setAddressNotice(null);
  };

  const buildAddressCountryFields = React.useCallback(
    (current: AddressFormState, countryName: string) => {
      // A mobile already typed keeps its own code.
      const nextCountryCode = current.phoneNumber.trim()
        ? current.countryCode
        : COUNTRY_DIAL_CODE_BY_NAME[countryName] || current.countryCode;

      return {
        country: countryName,
        countryCode: nextCountryCode,
        fullPhoneNumber: buildFullPhoneNumber(nextCountryCode, current.phoneNumber),
      };
    },
    []
  );

  const runPostalLookup = React.useCallback(
    async (postalCode: string, countryName: string, sequenceId: number) => {
      const selectedCountryCode = getCountryIso2(countryName);
      // Abroad the buyer types the place in, so a code we cannot find is not an error.
      const showLookupError = (message: string) => {
        if (selectedCountryCode === 'IN') {
          setAddressFieldErrors((current) => ({ ...current, zip: message }));
        }
      };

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
          showLookupError('Could not find location details for this postal code.');
          return;
        }

        const resolvedCountryName =
          getCountryName(location.countryCode) ?? getCountryName(location.country) ?? undefined;

        setAddressFormState((current) => ({
          ...current,
          ...(resolvedCountryName ? buildAddressCountryFields(current, resolvedCountryName) : {}),
          zip: postalCode,
          city: location.city?.trim() || current.city,
          state: getAddressFields(resolvedCountryName ?? current.country).hasState
            ? location.state?.trim() || current.state
            : current.state,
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

        showLookupError('Unable to fetch postal code details right now.');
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
    cancelPostalLookup();
    setAddressFormState((current) => {
      return {
        ...current,
        ...buildAddressCountryFields(current, countryName),
        city: '',
        state: '',
        zip: '',
      };
    });
    setAddressFieldErrors((current) => ({
      ...current,
      country: undefined,
      countryCode: undefined,
      phoneNumber: undefined,
      city: undefined,
      state: undefined,
      zip: undefined,
    }));
    setAddressNotice(null);
  };

  const handleAddressZipChange = (postalCode: string) => {
    updateAddressField('zip', postalCode);
    queuePostalLookup(postalCode, addressFormState.country);
  };

  const resetAddressForm = React.useCallback(
    (clearNotice: boolean = true) => {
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

    if (addressFields.hasState && !payload.state) {
      nextErrors.state = `${addressFields.stateLabel} is required.`;
    }

    if (addressFields.hasPostcode && !payload.zip) {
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
      if (!addressToEdit) {
        await createAddressMutation.mutateAsync(validatedPayload);
      } else {
        await updateAddressMutation.mutateAsync({
          addressId: addressToEdit.id,
          payload: validatedPayload,
        });
      }

      resetAddressForm(false);
      onSaved?.(!addressToEdit ? 'Address added successfully.' : 'Address updated successfully.');
      onClose();
    } catch (error: unknown) {
      setAddressNotice({
        tone: 'error',
        message: getAddressErrorMessage(!addressToEdit ? 'create' : 'update', error),
      });
    }
  };

  const fullNameParts = addressFormState.name.trim().split(/\s+/).filter(Boolean);
  const firstNameValue = fullNameParts[0] ?? '';
  const lastNameValue = fullNameParts.slice(1).join(' ');
  const normalizePostalCode = (value: string) =>
    value
      .toUpperCase()
      .replace(/[^A-Z0-9\s-]/g, '')
      .replace(/\s+/g, ' ')
      .trimStart()
      .slice(0, 12);
  const updateNameFromParts = (firstName: string, lastName: string) => {
    const merged = `${firstName} ${lastName}`.trim();
    handleAddressFieldChange('name', merged);
  };

  React.useEffect(() => {
    if (isOpen) {
      if (addressToEdit) {
        setAddressFormState(createAddressFormState(addressToEdit));
      } else {
        setAddressFormState(createInitialAddressFormState());
      }
      setAddressFieldErrors({});
      setAddressNotice(null);
    }
  }, [addressToEdit, isOpen]);

  const addressSubmitting = createAddressMutation.isPending || updateAddressMutation.isPending;

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DrawerContent side="right" className="w-full max-w-[560px] p-0 sm:max-w-[560px]">
        <DrawerHeader className="pr-14">
          <DrawerTitle>{!addressToEdit ? 'Add a new address' : 'Edit saved address'}</DrawerTitle>
          <DrawerDescription>
            Fill name, phone, country, complete address, type, and location.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody className="px-5 py-4">
          <form id={addressFormId} onSubmit={handleAddressSubmit}>
            <div className="grid grid-cols-1 gap-4">
              {addressNotice && (
                <NoticeBanner tone={addressNotice.tone} message={addressNotice.message} />
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  value={firstNameValue}
                  onChange={(event) => updateNameFromParts(event.target.value, lastNameValue)}
                  placeholder="First name"
                  autoComplete="given-name"
                  error={addressFieldErrors.name}
                  required
                  nativeRequired
                />
                <Input
                  label="Last Name"
                  value={lastNameValue}
                  onChange={(event) => updateNameFromParts(firstNameValue, event.target.value)}
                  placeholder="Last name"
                  autoComplete="family-name"
                />
              </div>

              <PhoneInput
                label="Phone Number"
                value={addressFormState.fullPhoneNumber}
                onChange={handleAddressPhoneChange}
                placeholder="Enter phone number with country code"
                defaultCountry={phoneCountry}
                country={phoneCountry}
                error={addressFieldErrors.phoneNumber ?? addressFieldErrors.countryCode}
                required
              />

              <ProfileSelect
                label="Address Type"
                value={addressFormState.addressType}
                onChange={(value) => handleAddressFieldChange('addressType', value)}
                options={ADDRESS_TYPE_OPTIONS}
                error={addressFieldErrors.addressType}
              />

              <div className="w-full space-y-1.5 text-left">
                <Label
                  className={cn(
                    AUTH_LABEL_CLASSNAME,
                    addressFieldErrors.country && 'text-destructive'
                  )}
                >
                  Country
                </Label>
                <CountrySelect
                  value={addressFormState.country}
                  onChange={handleAddressCountryChange}
                  invalid={Boolean(addressFieldErrors.country)}
                />
                {addressFieldErrors.country ? (
                  <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
                    <Info className="h-3.5 w-3.5" />
                    {addressFieldErrors.country}
                  </p>
                ) : null}
              </div>

              <ProfileTextarea
                label="Street Address"
                value={addressFormState.address}
                onChange={(value) => handleAddressFieldChange('address', value)}
                placeholder="Street, area, landmark"
                error={addressFieldErrors.address}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {addressFields.hasPostcode ? (
                  <div className="space-y-1.5">
                    <Input
                      label="ZIP / Postal Code"
                      value={addressFormState.zip}
                      onChange={(event) => {
                        const normalizedZip = normalizePostalCode(event.target.value);
                        handleAddressZipChange(normalizedZip);
                      }}
                      onBlur={(event) => {
                        const normalizedZip = normalizePostalCode(event.target.value).trim();
                        handleAddressFieldChange('zip', normalizedZip);
                        handleAddressZipBlur(normalizedZip);
                      }}
                      placeholder="SW1A 1AA"
                      autoComplete="postal-code"
                      error={addressFieldErrors.zip}
                      required
                      nativeRequired
                      suffix={
                        postalLookupLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#657084]" />
                        ) : undefined
                      }
                    />
                    {postalLookupLoading && !addressFieldErrors.zip ? (
                      <p className="flex items-center gap-1 text-xs font-medium text-[#7e8795]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Looking up postal details...
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <Input
                  label="City"
                  value={addressFormState.city}
                  onChange={(event) => handleAddressFieldChange('city', event.target.value)}
                  placeholder="City"
                  autoComplete="address-level2"
                  error={addressFieldErrors.city}
                  required
                  nativeRequired
                />

                {addressFields.hasState ? (
                  <Input
                    label={addressFields.stateLabel}
                    value={addressFormState.state}
                    onChange={(event) => handleAddressFieldChange('state', event.target.value)}
                    placeholder={addressFields.stateLabel}
                    autoComplete="address-level1"
                    error={addressFieldErrors.state}
                    required
                    nativeRequired
                  />
                ) : null}
              </div>

              <div className="w-full space-y-1.5 text-left">
                <Label
                  className={addressFieldErrors.addressLocation ? 'text-destructive' : undefined}
                >
                  Address Location
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {ADDRESS_LOCATION_OPTIONS.map((option) => {
                    const isSelected = addressFormState.addressLocation === option.value;
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          'cursor-pointer rounded-xl border px-2 py-2 text-center text-xs font-semibold transition-all sm:text-sm',
                          isSelected
                            ? 'border-[#24548b] bg-[#f4f9ff] text-[#24548b]'
                            : 'border-[#d5e3f0] bg-white text-[#4f5968] hover:bg-[#f7fbff]',
                          addressFieldErrors.addressLocation && 'border-destructive/60'
                        )}
                      >
                        <input
                          type="radio"
                          name="address-location"
                          value={option.value}
                          checked={isSelected}
                          onChange={() => handleAddressFieldChange('addressLocation', option.value)}
                          className="sr-only"
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
                {addressFieldErrors.addressLocation && (
                  <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
                    <Info className="h-3.5 w-3.5" />
                    {addressFieldErrors.addressLocation}
                  </p>
                )}
              </div>
            </div>
          </form>
        </DrawerBody>

        <DrawerFooter className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetAddressForm();
              onClose();
            }}
            disabled={addressSubmitting}
          >
            Cancel
          </Button>

          <Button type="submit" form={addressFormId} disabled={!user || addressSubmitting}>
            {addressSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Saving...
              </>
            ) : !addressToEdit ? (
              'Save Address'
            ) : (
              'Update Address'
            )}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default AddressFormDrawer;
