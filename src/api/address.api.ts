import {
  type AddressPayload,
  backendAddressPatchPayloadSchema,
  backendAddressPayloadSchema,
  backendUserAddressSchema,
  toBackendAddressPatchPayload,
  toBackendAddressPayload,
} from '@/types/address.types';

import type { BaseQueryConfig } from './base.query';

const ADDRESS_BASE_PATH = '/users/address';

export interface UpdateMyAddressRequestArg {
  addressId: number;
  payload: Partial<AddressPayload>;
}

export const buildGetMyAddressesRequest = (): BaseQueryConfig => {
  return {
    url: ADDRESS_BASE_PATH,
    method: 'GET',
    schema: backendUserAddressSchema.array(),
    responseLabel: 'my addresses response',
  };
};

export const buildCreateMyAddressRequest = (payload: AddressPayload): BaseQueryConfig => {
  return {
    url: ADDRESS_BASE_PATH,
    method: 'POST',
    data: backendAddressPayloadSchema.parse(toBackendAddressPayload(payload)),
    schema: backendUserAddressSchema,
    responseLabel: 'create address response',
  };
};

export const buildUpdateMyAddressRequest = ({
  addressId,
  payload,
}: UpdateMyAddressRequestArg): BaseQueryConfig => {
  return {
    url: `${ADDRESS_BASE_PATH}/${addressId}`,
    method: 'PATCH',
    data: backendAddressPatchPayloadSchema.parse(toBackendAddressPatchPayload(payload)),
    schema: backendUserAddressSchema,
    responseLabel: 'update address response',
  };
};

export const buildDeleteMyAddressRequest = (addressId: number): BaseQueryConfig => {
  return {
    url: `${ADDRESS_BASE_PATH}/${addressId}`,
    method: 'DELETE',
    schema: backendUserAddressSchema,
    responseLabel: 'delete address response',
  };
};
