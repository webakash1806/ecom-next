import { useGetActiveDealsQuery } from '@/store/api/dealOfTheDayApi';
import type { DealOfTheDayItem } from '@/types/dealOfTheDay.types';

export const useActiveDealsQuery = (enabled: boolean = true) => {
  return useGetActiveDealsQuery(undefined, {
    skip: !enabled,
  });
};

export type { DealOfTheDayItem };
