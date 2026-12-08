import { type PolicyPageSlug, policyPageSlugValues } from '@/types/settings.types';

const policyPageMeta: Record<PolicyPageSlug, { title: string; summary: string }> = {
  'legal-pages': {
    title: 'Legal Pages',
    summary: 'Read legal notices and compliance details for Etasi services.',
  },
  'anti-counterfeit': {
    title: 'Anti-Counterfeit',
    summary: 'Learn how Etasi verifies product authenticity and handles counterfeit reports.',
  },
  'shipping-policy': {
    title: 'Shipping Policy',
    summary: 'Review shipment timelines, delivery coverage, and shipping charges.',
  },
  'order-cancellation-policy': {
    title: 'Order Cancellation Policy',
    summary: 'Understand when and how orders can be cancelled.',
  },
  'return-policy': {
    title: 'Return Policy',
    summary: 'See return eligibility rules and return processing timelines.',
  },
  'terms-of-service': {
    title: 'Terms & Conditions',
    summary: 'Review the terms that govern your use of the Etasi website and services.',
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    summary: 'Understand how personal data is collected, used, and protected.',
  },
};

const supportedPolicyPageSlugs = new Set<PolicyPageSlug>(policyPageSlugValues);
const policyPagePaths = policyPageSlugValues.map((slug) => `/${slug}`);
const supportedPolicyPagePaths = new Set<string>(policyPagePaths);

export const isPolicyPageSlug = (value: string): value is PolicyPageSlug => {
  return supportedPolicyPageSlugs.has(value as PolicyPageSlug);
};

export const getPolicyPagePath = (slug: PolicyPageSlug): string => `/${slug}`;

export const isPolicyPagePath = (pathname: string): boolean => {
  return supportedPolicyPagePaths.has(pathname);
};

export const getPolicyPageMeta = (slug: PolicyPageSlug) => policyPageMeta[slug];
