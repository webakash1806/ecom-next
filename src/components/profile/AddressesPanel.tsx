import React from 'react';

import { Info, Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';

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
import type { AuthUser } from '@/helpers/auth.helpers';
import { cn } from '@/lib/utils';

import { NoticeBanner, PanelShell, ProfileSelect, ProfileTextarea } from './ProfileFormControls';
import {
  ADDRESS_LOCATION_OPTIONS,
  ADDRESS_TYPE_OPTIONS,
  COUNTRY_OPTIONS,
} from './profile.constants';
import type {
  AddressFieldErrors,
  AddressFormState,
  AddressNotice,
  PhoneFieldMeta,
  UserAddress,
} from './profile.types';
import { formatAddressEnumLabel } from './profile.utils';

interface AddressesPanelProps {
  user: AuthUser | null;
  isAddressDrawerOpen: boolean;
  editingAddressId: number | null;
  addressFormState: AddressFormState;
  addressFieldErrors: AddressFieldErrors;
  addressNotice: AddressNotice | null;
  addressesError: string | null;
  addresses: UserAddress[];
  addressesLoading: boolean;
  addressSubmitting: boolean;
  addressDeletingId: number | null;
  postalLookupLoading: boolean;
  onAddressFieldChange: (
    field: keyof AddressFormState,
    value: AddressFormState[keyof AddressFormState]
  ) => void;
  onAddressCountryChange: (country: string) => void;
  onAddressPhoneChange: (fullPhoneNumber: string, meta: PhoneFieldMeta) => void;
  onAddressZipChange: (postalCode: string) => void;
  onAddressZipBlur: (postalCode: string) => void;
  onAddressSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onResetAddressForm: () => void;
  onOpenAddAddressDrawer: () => void;
  onCloseAddressDrawer: () => void;
  onStartEditingAddress: (address: UserAddress) => void;
  onDeleteAddress: (addressId: number) => void;
}

const AddressesPanel: React.FC<AddressesPanelProps> = ({
  user,
  isAddressDrawerOpen,
  editingAddressId,
  addressFormState,
  addressFieldErrors,
  addressNotice,
  addressesError,
  addresses,
  addressesLoading,
  addressSubmitting,
  addressDeletingId,
  postalLookupLoading,
  onAddressFieldChange,
  onAddressCountryChange,
  onAddressPhoneChange,
  onAddressZipChange,
  onAddressZipBlur,
  onAddressSubmit,
  onResetAddressForm,
  onOpenAddAddressDrawer,
  onCloseAddressDrawer,
  onStartEditingAddress,
  onDeleteAddress,
}) => {
  const addressFormId = 'address-drawer-form';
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
    onAddressFieldChange('name', merged);
  };

  return (
    <PanelShell title="My Address">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.9rem] text-[#7e8795]">
              {addresses.length === 1 ? '1 saved address' : `${addresses.length} saved addresses`}
            </p>
          </div>

          <Button type="button" size="xs" onClick={onOpenAddAddressDrawer} disabled={!user}>
            <Plus size={14} />
            Add Address
          </Button>
        </div>

        <div className="space-y-3">
          {addressesError && <NoticeBanner tone="error" message={addressesError} />}
          {addressNotice && <NoticeBanner {...addressNotice} />}
        </div>

        {addressesLoading ? (
          <div className="flex min-h-[140px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
            <Loader2 size={18} className="mr-2 animate-spin" />
            Loading addresses...
          </div>
        ) : addresses.length > 0 ? (
          <div className="space-y-4">
            {addresses.map((address) => (
              <article
                key={address.id}
                className="rounded-[12px] border border-[#e6edf4] bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[1rem] font-semibold text-[#2f343d]">{address.name}</h3>
                      <span className="rounded-full border border-[#d7e5f5] bg-[#f4f9ff] px-2.5 py-1 text-[0.72rem] font-semibold tracking-[0.08em] text-[#24548b] uppercase">
                        {formatAddressEnumLabel(address.addressType)}
                      </span>
                      <span className="rounded-full border border-[#e4e8f1] bg-[#f8fafc] px-2.5 py-1 text-[0.72rem] font-semibold tracking-[0.08em] text-[#5f6b7c] uppercase">
                        {formatAddressEnumLabel(address.addressLocation)}
                      </span>
                    </div>

                    <p className="mt-3 text-[0.9rem] font-medium text-[#475467]">
                      {address.countryCode} {address.phoneNumber}
                    </p>
                    <p className="mt-2 text-[0.9rem] text-[#5f6b7c]">{address.address}</p>
                    <p className="mt-1 text-[0.88rem] text-[#7e8795]">
                      {address.city}, {address.state}, {address.zip}, {address.country}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onStartEditingAddress(address)}
                      disabled={addressSubmitting || addressDeletingId === address.id}
                    >
                      <Pencil size={14} />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onDeleteAddress(address.id)}
                      disabled={addressDeletingId === address.id || addressSubmitting}
                    >
                      {addressDeletingId === address.id ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        <>
                          <Trash2 size={14} />
                          Delete
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
            <MapPin className="mx-auto text-[#8aa3bf]" size={24} />
            <h3 className="mt-3 text-[1rem] font-semibold text-[#2f343d]">
              No addresses saved yet
            </h3>
            <p className="mt-1 text-[0.9rem] text-[#7e8795]">
              Add your first address using the button above.
            </p>
          </div>
        )}
      </section>

      <Drawer
        open={isAddressDrawerOpen}
        onOpenChange={(open) => {
          if (!open) {
            onCloseAddressDrawer();
          }
        }}
      >
        <DrawerContent side="right" className="w-full max-w-[560px] p-0 sm:max-w-[560px]">
          <DrawerHeader className="pr-14">
            <DrawerTitle>
              {editingAddressId === null ? 'Add a new address' : 'Edit saved address'}
            </DrawerTitle>
            <DrawerDescription>
              Fill name, phone, complete address, city, ZIP, country, type, and location.
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody className="px-5 py-4">
            <form id={addressFormId} onSubmit={onAddressSubmit}>
              <div className="grid grid-cols-1 gap-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="First Name"
                    value={firstNameValue}
                    onChange={(event) => updateNameFromParts(event.target.value, lastNameValue)}
                    placeholder="First name"
                    autoComplete="given-name"
                    error={addressFieldErrors.name}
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
                  onChange={onAddressPhoneChange}
                  placeholder="Enter phone number with country code"
                  error={addressFieldErrors.phoneNumber ?? addressFieldErrors.countryCode}
                />

                <ProfileSelect
                  label="Address Type"
                  value={addressFormState.addressType}
                  onChange={(value) => onAddressFieldChange('addressType', value)}
                  options={ADDRESS_TYPE_OPTIONS}
                  error={addressFieldErrors.addressType}
                />

                <ProfileTextarea
                  label="Street Address"
                  value={addressFormState.address}
                  onChange={(value) => onAddressFieldChange('address', value)}
                  placeholder="Street, area, landmark"
                  error={addressFieldErrors.address}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Input
                      label="ZIP / Postal Code"
                      value={addressFormState.zip}
                      onChange={(event) => {
                        const normalizedZip = normalizePostalCode(event.target.value);
                        onAddressZipChange(normalizedZip);
                      }}
                      onBlur={(event) => {
                        const normalizedZip = normalizePostalCode(event.target.value).trim();
                        onAddressFieldChange('zip', normalizedZip);
                        onAddressZipBlur(normalizedZip);
                      }}
                      placeholder="SW1A 1AA"
                      autoComplete="postal-code"
                      error={addressFieldErrors.zip}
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

                  <Input
                    label="City"
                    value={addressFormState.city}
                    onChange={(event) => onAddressFieldChange('city', event.target.value)}
                    placeholder="City"
                    autoComplete="address-level2"
                    error={addressFieldErrors.city}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="State"
                    value={addressFormState.state}
                    onChange={(event) => onAddressFieldChange('state', event.target.value)}
                    placeholder="State"
                    autoComplete="address-level1"
                    error={addressFieldErrors.state}
                  />

                  <ProfileSelect
                    label="Country"
                    value={addressFormState.country}
                    onChange={onAddressCountryChange}
                    options={COUNTRY_OPTIONS}
                    error={addressFieldErrors.country}
                  />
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
                            onChange={() => onAddressFieldChange('addressLocation', option.value)}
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
                onResetAddressForm();
                onCloseAddressDrawer();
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
              ) : editingAddressId === null ? (
                'Save Address'
              ) : (
                'Update Address'
              )}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </PanelShell>
  );
};

export default AddressesPanel;
