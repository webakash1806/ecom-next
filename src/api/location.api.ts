import { buildQueryParams } from '@/helpers/api.helpers';
import type { LocationLookupQuery } from '@/types/location.types';
import { locationLookupQuerySchema, locationLookupResultSchema } from '@/types/location.types';

import type { BaseQueryConfig } from './base.query';

const LOCATION_BASE_PATH = '/location';

export const buildLookupLocationRequest = (query: LocationLookupQuery): BaseQueryConfig => {
  const parsedQuery = locationLookupQuerySchema.parse(query);

  return {
    url: `${LOCATION_BASE_PATH}/lookup`,
    method: 'GET',
    params: buildQueryParams(parsedQuery),
    schema: locationLookupResultSchema,
    responseLabel: 'location lookup response',
  };
};
