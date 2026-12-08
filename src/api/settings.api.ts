import {
  type PolicyPageSlug,
  marqueeTextsResponseSchema,
  policyPageSchema,
  publicSiteSettingsSchema,
} from '@/types/settings.types';

import type { BaseQueryConfig } from './base.query';

const SETTINGS_BASE_PATH = '/settings';

export const buildGetSiteSettingsRequest = (): BaseQueryConfig => {
  return {
    url: SETTINGS_BASE_PATH,
    method: 'GET',
    schema: publicSiteSettingsSchema,
    responseLabel: 'site settings response',
  };
};

export const buildGetPolicyPageRequest = (slug: PolicyPageSlug): BaseQueryConfig => {
  return {
    url: `${SETTINGS_BASE_PATH}/policies/${encodeURIComponent(slug)}`,
    method: 'GET',
    schema: policyPageSchema,
    responseLabel: `policy page response (${slug})`,
  };
};

export const buildGetMarqueeTextsRequest = (): BaseQueryConfig => {
  return {
    url: `${SETTINGS_BASE_PATH}/marquee-texts`,
    method: 'GET',
    schema: marqueeTextsResponseSchema,
    responseLabel: 'marquee texts response',
  };
};
