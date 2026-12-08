import type { NewsletterSubscribePayload } from '@/types/newsletter.types';
import {
  newsletterSubscribePayloadSchema,
  newsletterSubscriberSchema,
} from '@/types/newsletter.types';

import type { BaseQueryConfig } from './base.query';

const NEWSLETTER_BASE_PATH = '/newsletter';

export const buildSubscribeNewsletterRequest = (
  payload: NewsletterSubscribePayload
): BaseQueryConfig => {
  return {
    url: NEWSLETTER_BASE_PATH,
    method: 'POST',
    data: newsletterSubscribePayloadSchema.parse(payload),
    schema: newsletterSubscriberSchema,
    responseLabel: 'newsletter subscribe response',
  };
};
