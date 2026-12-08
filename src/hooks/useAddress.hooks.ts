import {
  useCreateMyAddressMutation as useCreateMyAddressMutationBase,
  useDeleteMyAddressMutation as useDeleteMyAddressMutationBase,
  useGetMyAddressesQuery,
  useUpdateMyAddressMutation as useUpdateMyAddressMutationBase,
} from '@/store/api/addressApi';
import type { AddressPayload, UserAddress } from '@/types/address.types';

type UpdateAddressVariables = {
  addressId: number;
  payload: Partial<AddressPayload>;
};

export const useMyAddressesQuery = (enabled: boolean = true) => {
  return useGetMyAddressesQuery(undefined, {
    skip: !enabled,
  });
};

export const useCreateAddressMutation = () => {
  const [trigger, state] = useCreateMyAddressMutationBase();

  return {
    ...state,
    isPending: state.isLoading,
    mutateAsync: (payload: AddressPayload) => trigger(payload).unwrap(),
    variables: state.originalArgs,
  };
};

export const useUpdateAddressMutation = () => {
  const [trigger, state] = useUpdateMyAddressMutationBase();

  return {
    ...state,
    isPending: state.isLoading,
    mutateAsync: (variables: UpdateAddressVariables) => trigger(variables).unwrap(),
    variables: state.originalArgs,
  };
};

export const useDeleteAddressMutation = () => {
  const [trigger, state] = useDeleteMyAddressMutationBase();

  return {
    ...state,
    isPending: state.isLoading,
    mutateAsync: (addressId: number) => trigger(addressId).unwrap(),
    variables: state.originalArgs,
  };
};

export type { UserAddress };
