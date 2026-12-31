import { getCountryIso2 } from './country.helpers';

// From WooCommerce's country list, so the shop asks for the same boxes the old site did. A box
// that is hidden or optional there is not shown here. The admin has its own copy of these lists.
const NO_STATE = new Set(
  (
    'AE AF AT AX BA BE BG BH BI BW BZ CH CW CY CZ DE DK EE ET FI FR GB GF GG GP GR HU IL IM IS KR ' +
    'KW LB LI LK LU LV MF MO MQ MT NL NO NZ PL PR PT QA RE RS RW SE SG SI SK VN YT'
  ).split(' ')
);

const NO_POSTCODE = new Set(
  'AE AO BD BH BJ BO BS BW BZ CL CO CW GH GT HK JM KN MO MZ NG NP QA SR ST UG VN WS ZW'.split(' ')
);

const STATE_LABELS: Readonly<Record<string, string>> = {
  County: 'AL IE RO',
  Province: 'AO CA CN CR DO EC ID IT MZ PA ES TR ZA',
  District: 'BD ST UG',
  Department: 'BJ BO CO GT HN NI PY SV UY',
  Region: 'CL GH HK',
  Parish: 'JM KN',
  Prefecture: 'JP',
  Zone: 'NP',
  Municipality: 'MD',
};

/** Which boxes an address in this country has. A box that is shown is also required. */
export const getAddressFields = (country?: string | null) => {
  const iso2 = getCountryIso2(country) ?? 'IN';

  return {
    hasState: !NO_STATE.has(iso2),
    hasPostcode: !NO_POSTCODE.has(iso2),
    stateLabel:
      Object.keys(STATE_LABELS).find((label) => STATE_LABELS[label].split(' ').includes(iso2)) ??
      'State',
    // The PIN code fills the state in, and the shipping rate depends on it.
    isStateLocked: iso2 === 'IN',
  };
};
