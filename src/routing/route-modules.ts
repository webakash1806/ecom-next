import type { ComponentType, LazyExoticComponent } from 'react';

import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { isPolicyPagePath } from '@/helpers/policy.helpers';
import { lazy } from '@/lib/lazy';

type RouteComponent = ComponentType<object>;

type RouteModule<T extends RouteComponent> = {
  default: T;
};

type LazyComponentWithPreload<T extends RouteComponent> = LazyExoticComponent<T> & {
  preload: () => Promise<RouteModule<T>>;
};

type RouteImporter<T extends RouteComponent> = () => Promise<RouteModule<T>>;

const lazyWithPreload = <T extends RouteComponent>(
  importer: RouteImporter<T>
): LazyComponentWithPreload<T> => {
  const Component = lazy(importer) as LazyComponentWithPreload<T>;
  Component.preload = importer;
  return Component;
};

const routeImporters = {
  auth: () => import('@/views/Auth'),
  brandDetail: () => import('@/views/BrandDetail'),
  brands: () => import('@/views/Brands'),
  cart: () => import('@/views/Cart'),
  categories: () => import('@/views/Categories'),
  categoryDetail: () => import('@/views/CategoryDetail'),
  contact: () => import('@/views/Contact'),
  dealOfTheDay: () => import('@/views/DealOfTheDay'),
  forgotPassword: () => import('@/views/ForgotPassword'),
  home: () => import('@/views/Home'),
  notFound: () => import('@/views/NotFound'),
  orderConfirmation: () => import('@/views/OrderConfirmation'),
  onSale: () => import('@/views/OnSale'),
  paymentCallback: () => import('@/views/PaymentCallback'),
  policyPage: () => import('@/views/PolicyPage'),
  productDetail: () => import('@/views/ProductDetail'),
  profile: () => import('@/views/Profile'),
  resetPassword: () => import('@/views/ResetPassword'),
  sendOtp: () => import('@/views/SendOtp'),
  shop: () => import('@/views/Shop'),
  trackOrder: () => import('@/views/TrackOrder'),
} as const;

export const routeComponents = {
  Auth: lazyWithPreload(routeImporters.auth),
  BrandDetail: lazyWithPreload(routeImporters.brandDetail),
  Brands: lazyWithPreload(routeImporters.brands),
  Cart: lazyWithPreload(routeImporters.cart),
  Categories: lazyWithPreload(routeImporters.categories),
  CategoryDetail: lazyWithPreload(routeImporters.categoryDetail),
  Contact: lazyWithPreload(routeImporters.contact),
  DealOfTheDay: lazyWithPreload(routeImporters.dealOfTheDay),
  ForgotPassword: lazyWithPreload(routeImporters.forgotPassword),
  Home: lazyWithPreload(routeImporters.home),
  NotFound: lazyWithPreload(routeImporters.notFound),
  OrderConfirmation: lazyWithPreload(routeImporters.orderConfirmation),
  OnSale: lazyWithPreload(routeImporters.onSale),
  PaymentCallback: lazyWithPreload(routeImporters.paymentCallback),
  PolicyPage: lazyWithPreload(routeImporters.policyPage),
  ProductDetail: lazyWithPreload(routeImporters.productDetail),
  Profile: lazyWithPreload(routeImporters.profile),
  ResetPassword: lazyWithPreload(routeImporters.resetPassword),
  SendOtp: lazyWithPreload(routeImporters.sendOtp),
  Shop: lazyWithPreload(routeImporters.shop),
  TrackOrder: lazyWithPreload(routeImporters.trackOrder),
} as const;

const normalizeHref = (href: string): string => {
  const trimmedHref = href.trim();

  if (!trimmedHref) {
    return '/';
  }

  try {
    const parsedUrl = new URL(trimmedHref, window.location.origin);
    return `${parsedUrl.pathname}${parsedUrl.search}`;
  } catch {
    return trimmedHref.startsWith('/') ? trimmedHref : '/';
  }
};

const preloadByPathname = (pathname: string) => {
  if (pathname === '/') {
    return routeComponents.Home.preload();
  }

  if (pathname === '/about') {
    return undefined;
  }

  if (pathname === '/brands') {
    return routeComponents.Brands.preload();
  }

  if (pathname.startsWith('/shop/brand/')) {
    return routeComponents.BrandDetail.preload();
  }

  if (pathname === '/categories') {
    return routeComponents.Categories.preload();
  }

  if (pathname.startsWith('/product-category/')) {
    return routeComponents.CategoryDetail.preload();
  }

  if (pathname === '/contact') {
    return routeComponents.Contact.preload();
  }

  if (pathname === '/deal-of-the-day') {
    return routeComponents.DealOfTheDay.preload();
  }

  if (pathname.startsWith('/order-confirmation')) {
    return routeComponents.OrderConfirmation.preload();
  }

  if (pathname === '/cart') {
    return routeComponents.Cart.preload();
  }

  if (pathname === '/on-sale') {
    return routeComponents.OnSale.preload();
  }

  if (pathname === SHOP_PATH) {
    return routeComponents.Shop.preload();
  }

  if (pathname.startsWith('/product/')) {
    return routeComponents.ProductDetail.preload();
  }

  if (pathname === '/payment/callback') {
    return routeComponents.PaymentCallback.preload();
  }

  if (isPolicyPagePath(pathname)) {
    return routeComponents.PolicyPage.preload();
  }

  if (pathname === '/auth') {
    return routeComponents.Auth.preload();
  }

  if (pathname === '/profile') {
    return routeComponents.Profile.preload();
  }

  if (pathname === '/forgot-password') {
    return routeComponents.ForgotPassword.preload();
  }

  if (pathname === '/reset-password') {
    return routeComponents.ResetPassword.preload();
  }

  if (pathname === '/send-otp') {
    return routeComponents.SendOtp.preload();
  }

  return undefined;
};

export const prefetchRouteByHref = (href: string): Promise<unknown> | undefined => {
  const normalizedHref = normalizeHref(href);
  const pathname = normalizedHref.split('?')[0].replace(/(.)\/+$/, '$1');

  if (!pathname) {
    return undefined;
  }

  return preloadByPathname(pathname);
};

export const prefetchLikelyRoutes = (hrefs: string[]) => {
  hrefs.forEach((href) => {
    void prefetchRouteByHref(href);
  });
};
