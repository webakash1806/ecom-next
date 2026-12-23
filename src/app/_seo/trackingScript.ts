/** The public tag IDs from Settings > Events & Tracking in the admin; the API never sends secrets. */
export type TrackingIds = {
  gtmId: string | null;
  ga4Id: string | null;
  adsId: string | null;
  adsLabel: string | null;
  metaPixelId: string | null;
  googleVerification: string | null;
  metaVerification: string | null;
};

// The EU, Iceland, Liechtenstein, Norway, the UK and Switzerland: tags there need a yes first.
// ponytail: the shop sells in India, so there is no cookie banner; add one before selling there.
const ASK_FIRST = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH';

/**
 * Consent first, then Tag Manager, then the IDs its tags use. This order matters: a tag that
 * starts before the consent line would ignore it. `tracking_ready` is what starts every tag.
 */
export const buildTrackingScript = ({ gtmId, ga4Id, adsId, adsLabel, metaPixelId }: TrackingIds): string => {
  // "<" cannot end the script early, whatever the values hold.
  const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
  const consent = (state: string) => ({
    ad_storage: state,
    ad_user_data: state,
    ad_personalization: state,
    analytics_storage: state,
  });
  return [
    'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}',
    `gtag('consent','default',${json(consent('granted'))});`,
    `gtag('consent','default',${json({ ...consent('denied'), region: ASK_FIRST.split(' ') })});`,
    "dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});",
    `dataLayer.push(${json({ event: 'tracking_ready', tracking: { ga4Id, adsId, adsLabel, metaPixelId } })});`,
    `(function(d){var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+${json(gtmId)};d.head.appendChild(s)})(document);`,
  ].join('\n');
};
