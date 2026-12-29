'use client';

// Reports each sale from the buyer's browser once. The order is remembered here until the backend
// says it is done, so a buyer who closed the tab after paying is still reported to Google Ads on the
// next visit. Analytics and Facebook don't wait for that: the backend tells them itself.
import { useEffect } from 'react';

import axiosInstance from '@/config/axios.config';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';

import { SALE_EVENT, type Sale, trackPurchase } from './tracking';
import { forgetSale, readWaitingSales } from './waiting-sales';

let isReporting = false;
let isAskedAgain = false;

const reportSales = async (): Promise<void> => {
  if (!window.dataLayer) return;
  if (isReporting) {
    isAskedAgain = true; // paid while the last question was still on its way
    return;
  }
  isReporting = true;
  try {
    for (const orderId of readWaitingSales()) {
      const { data } = await axiosInstance.post<{ isDone: boolean; sale: Sale | null }>(
        `/orders/${orderId}/sale`
      );
      if (data.isDone) forgetSale(orderId);
      if (!data.sale) continue;
      trackPurchase(data.sale, () => {
        axiosInstance
          .post(`/orders/${orderId}/sale/sent`)
          .then(() => forgetSale(orderId))
          .catch(() => undefined); // asked again on the next page load
      });
    }
  } catch {
    // Signed out or offline: the next page load tries again.
  } finally {
    isReporting = false;
  }
  if (isAskedAgain) {
    isAskedAgain = false;
    await reportSales();
  }
};

/** On page load, and right after an order is placed or paid. */
export const useReportSales = (): void => {
  const isSignedIn = Boolean(useAppSelector(selectUser));
  useEffect(() => {
    if (!isSignedIn) return;
    const report = () => void reportSales();
    report();
    window.addEventListener(SALE_EVENT, report);
    return () => window.removeEventListener(SALE_EVENT, report);
  }, [isSignedIn]);
};
