import React from 'react';

import { Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { AuthUser } from '@/helpers/auth.helpers';

import { NoticeBanner, PanelShell } from './ProfileFormControls';
import type { AddressNotice, UserAddress } from './profile.types';
import { formatAddressEnumLabel } from './profile.utils';

interface AddressesPanelProps {
  user: AuthUser | null;
  addressNotice: AddressNotice | null;
  addressesError: string | null;
  addresses: UserAddress[];
  addressesLoading: boolean;
  addressDeletingId: number | null;
  onOpenAddAddressDrawer: () => void;
  onStartEditingAddress: (address: UserAddress) => void;
  onDeleteAddress: (addressId: number) => void;
}

const AddressesPanel: React.FC<AddressesPanelProps> = ({
  user,
  addressNotice,
  addressesError,
  addresses,
  addressesLoading,
  addressDeletingId,
  onOpenAddAddressDrawer,
  onStartEditingAddress,
  onDeleteAddress,
}) => {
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
                      {[address.city, address.state, address.zip, address.country]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onStartEditingAddress(address)}
                      disabled={addressDeletingId === address.id}
                    >
                      <Pencil size={14} />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onDeleteAddress(address.id)}
                      disabled={addressDeletingId === address.id}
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
    </PanelShell>
  );
};

export default AddressesPanel;
