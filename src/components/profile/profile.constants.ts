import {
  CircleHelp,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Ticket,
  Truck,
  User,
} from 'lucide-react';

import { COUNTRY_NAMES } from '@/helpers/country.helpers';
import type { AddressLocation, AddressType } from '@/types/address.types';

import type { MenuItem, SimplePanelRow, Tab } from './profile.types';

export { COUNTRY_DIAL_CODE_BY_NAME } from '@/helpers/country.helpers';

export const VALID_TABS: readonly Tab[] = [
  'profile',
  'orders',
  'questions',
  'wishlist',
  'addresses',
  'support',
  'coupons',
  'track',
];

export const MENU_ITEMS: readonly MenuItem[] = [
  { id: 'profile', label: 'Profile Info', icon: User },
  { id: 'orders', label: 'My Order', icon: Package },
  { id: 'questions', label: 'My Questions', icon: CircleHelp },
  { id: 'wishlist', label: 'Wish List', icon: Heart },
  { id: 'addresses', label: 'My Address', icon: MapPin },
  { id: 'support', label: 'Support Ticket', icon: MessageCircle },
  { id: 'coupons', label: 'Coupons', icon: Ticket },
  { id: 'track', label: 'Track Order', icon: Truck },
];

export const ADDRESS_TYPE_OPTIONS: ReadonlyArray<{ value: AddressType; label: string }> = [
  { value: 'shipping', label: 'Shipping' },
  { value: 'billing', label: 'Billing' },
];

export const ADDRESS_LOCATION_OPTIONS: ReadonlyArray<{ value: AddressLocation; label: string }> = [
  { value: 'home', label: 'Home' },
  { value: 'office', label: 'Office' },
  { value: 'permanent', label: 'Permanent' },
];

export const COUNTRY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = COUNTRY_NAMES.map(
  (countryName) => ({
    value: countryName,
    label: countryName,
  })
);

export const AUTH_TEXTAREA_CLASSNAME = ` min-h-[120px]`;
export const AUTH_LABEL_CLASSNAME = 'text-muted-foreground/80 font-semibold text-xs';
export const AUTH_SELECT_TRIGGER_CLASSNAME = 'border-border/80 bg-muted/20 rounded-lg';

const WISHLIST_ITEMS: readonly SimplePanelRow[] = [
  { title: 'Signature Wedding Album', detail: 'Soft-touch finish with 30 curated spreads.' },
  { title: 'Studio Print Bundle', detail: 'High-resolution photo pack for client delivery.' },
];

const SUPPORT_ITEMS: readonly SimplePanelRow[] = [
  { title: 'Ticket #ET-319', detail: 'Frame edge alignment check', status: 'Open' },
  { title: 'Ticket #ET-281', detail: 'Shipping label correction', status: 'Resolved' },
];

const COUPON_ITEMS: readonly SimplePanelRow[] = [
  { title: 'SAVE15', detail: '15% off on custom print jobs' },
  { title: 'FREESHIP', detail: 'Free shipping on orders above Rs. 999' },
];

const TRACKING_ITEMS: readonly SimplePanelRow[] = [
  { title: 'Order Confirmed', detail: 'Payment received and invoice generated.' },
  { title: 'Packaging', detail: 'Your selected products are being prepared.' },
  { title: 'In Transit', detail: 'Shipment left the Bengaluru dispatch hub.' },
  { title: 'Out for Delivery', detail: 'Carrier will attempt delivery next.' },
];

export const getPanelTitle = (tab: Tab): string => {
  switch (tab) {
    case 'profile':
      return 'Profile Info';
    case 'orders':
      return 'My Order';
    case 'wishlist':
      return 'Wish List';
    case 'questions':
      return 'My Questions';
    case 'addresses':
      return 'My Address';
    case 'support':
      return 'Support Ticket';
    case 'coupons':
      return 'Coupons';
    case 'track':
      return 'Track Order';
    default:
      return 'Profile Info';
  }
};

export const getSimplePanelRows = (tab: Tab): readonly SimplePanelRow[] => {
  switch (tab) {
    case 'wishlist':
      return WISHLIST_ITEMS;
    case 'questions':
      return [];
    case 'support':
      return SUPPORT_ITEMS;
    case 'coupons':
      return COUPON_ITEMS;
    case 'track':
      return TRACKING_ITEMS;
    default:
      return [];
  }
};
