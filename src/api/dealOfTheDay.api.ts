import { dealOfTheDayListSchema } from '@/types/dealOfTheDay.types';

import type { BaseQueryConfig } from './base.query';

const DEAL_OF_THE_DAY_BASE_PATH = '/deal-of-the-day';

export const buildGetActiveDealsRequest = (): BaseQueryConfig => {
  return {
    url: DEAL_OF_THE_DAY_BASE_PATH,
    method: 'GET',
    schema: dealOfTheDayListSchema,
    responseLabel: 'deal of the day response',
  };
};
