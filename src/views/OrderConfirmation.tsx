'use client';

import { env } from '@/config/env';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { CheckCircle2, ChevronRight, Package, Receipt, ShoppingBag, Truck } from 'lucide-react';

import { NoticeBanner } from '@/components/profile/ProfileFormControls';
import { Button } from '@/components/ui/button';
import { getApiErrorStatus } from '@/helpers/error.helpers';
import { useMyOrderByIdQuery } from '@/hooks/useOrders.hooks';
import { usePaymentBankDetailsQuery } from '@/hooks/usePayment.hooks';

const OrderConfirmation: React.FC = () => {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const orderId = orderIdParam ? parseInt(orderIdParam, 10) : null;

  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  const {
    data: order,
    isLoading,
    error,
  } = useMyOrderByIdQuery(orderId ?? undefined, Boolean(orderId));

  const isBacs = order?.paymentMethod === 'bacs';
  const { data: bankDetail } = usePaymentBankDetailsQuery('domestic', isBacs);

  useEffect(() => {
    if (!order) return;
    if (countdown <= 0) {
      navigate(`/profile?tab=orders&orderId=${order.id}`);
      return;
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown, order, navigate]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <div className="mb-4 h-16 w-16 animate-pulse rounded-full bg-[#f4f9ff]"></div>
        <h2 className="text-xl font-semibold text-[#1e293b]">Verifying Order Details...</h2>
        <p className="mt-2 text-sm text-[#64748b]">Please wait while we confirm your order.</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <NoticeBanner
          tone="error"
          message={
            getApiErrorStatus(error) === 404
              ? "We couldn't find that order. It may have been placed under a different account."
              : 'Something went wrong while fetching your order details.'
          }
        />
        <Button onClick={() => navigate('/profile?tab=orders')} className="mt-6">
          Go to My Orders
        </Button>
      </div>
    );
  }

  const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 py-16 sm:px-6 sm:py-24">
      <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 ring-8 ring-green-50">
        <CheckCircle2 className="h-10 w-10 text-green-600" />
      </div>

      <h1 className="text-center text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
        Thank you for your order!
      </h1>
      <p className="mt-4 max-w-xl text-center text-base text-gray-500">
        We've received your order and are getting it ready to be shipped. We will notify you when it
        has been sent.
      </p>

      <div className="mt-10 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-5 sm:flex sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Order number</p>
            <p className="mt-1 text-lg font-bold text-gray-900">{order.orderNumber}</p>
          </div>
          <div className="mt-4 sm:mt-0 sm:text-right">
            <p className="text-sm font-medium text-gray-500">Date placed</p>
            <p className="mt-1 text-base font-semibold text-gray-900">{orderDate}</p>
          </div>
        </div>

        <div className="px-6 py-8 sm:p-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">Items Ordered</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {order.items.length} {order.items.length === 1 ? 'item' : 'items'} in this order
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                <Package className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">Shipping Status</h3>
                <p className="mt-1 text-sm text-gray-500 capitalize">
                  {order.status.replace(/_/g, ' ')}
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                <Receipt className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">Payment Method</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {order.paymentMethod === 'bacs'
                    ? 'Direct Bank Transfer'
                    : order.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : 'Online Payment'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {isBacs && bankDetail && (
          <div className="border-t border-gray-200 bg-white px-6 py-8 sm:px-8">
            <h3 className="mb-4 flex items-center text-lg font-semibold text-gray-900">
              <Receipt className="mr-2 h-5 w-5 text-[#24548b]" />
              Payment Instructions
            </h3>
            <div className="rounded-xl border border-[#e6edf4] bg-blue-50/30 p-6">
              <h4 className="text-[0.95rem] font-semibold text-[#1e0000]">
                Please make payment via RTGS or NEFT to the given bank details. After depositing,
                please share the following details with us at{' '}
                <a href="mailto:etasigroup@gmail.com" className="underline hover:text-blue-600">
                  etasigroup@gmail.com
                </a>
                :
              </h4>
              <ul className="mt-3 list-inside list-disc pl-2 text-[0.9rem] leading-6 text-[#2f343d]">
                <li>Amount</li>
                <li>Date of Transfer</li>
                <li>RTGS/NEFT Reference No.</li>
              </ul>
              <p className="mt-3 inline-block rounded border border-red-100 bg-red-50 p-2 text-[0.85rem] font-medium text-[#b42318]">
                * Note - If payment is not done within 12 hours, the order will be cancelled.
              </p>

              <div className="mt-6 flex flex-col gap-8 rounded-lg border border-gray-200 bg-white p-6 shadow-sm md:flex-row">
                <div className="flex-1">
                  <p className="mb-4 border-b pb-2 text-[0.78rem] font-bold tracking-[0.08em] text-[#7e8795] uppercase">
                    Our Bank Details
                  </p>
                  <div className="text-[0.9rem] leading-7 text-[#2f343d]">
                    <p className="mb-2 text-lg font-bold text-gray-900 uppercase">
                      {bankDetail.beneficiaryName}
                    </p>
                    <ul className="mt-2 space-y-2">
                      <li className="flex">
                        <span className="w-32 text-gray-500">Bank:</span>{' '}
                        <span className="font-medium">{bankDetail.bankName}</span>
                      </li>
                      <li className="flex">
                        <span className="w-32 text-gray-500">Account No:</span>{' '}
                        <span className="rounded bg-blue-50 px-2 py-0.5 font-medium tracking-wider text-blue-900">
                          {bankDetail.accountNumber}
                        </span>
                      </li>
                      <li className="flex">
                        <span className="w-32 text-gray-500">Account Type:</span>{' '}
                        <span className="font-medium">{bankDetail.accountType}</span>
                      </li>
                      <li className="flex">
                        <span className="w-32 text-gray-500">IFSC:</span>{' '}
                        <span className="rounded border border-gray-100 bg-gray-50 px-2 py-0.5 font-medium tracking-wider">
                          {bankDetail.ifscCode}
                        </span>
                      </li>
                      {bankDetail.branch && (
                        <li className="flex">
                          <span className="w-32 text-gray-500">Branch:</span>{' '}
                          <span className="font-medium">{bankDetail.branch}</span>
                        </li>
                      )}
                      {'upiId' in bankDetail &&
                        (bankDetail as { upiId?: string; qrCode?: string }).upiId && (
                          <li className="mt-3 flex border-t border-gray-100 pt-3">
                            <span className="w-32 font-semibold text-gray-500 text-gray-700">
                              UPI ID:
                            </span>{' '}
                            <span className="rounded border border-emerald-100 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                              {(bankDetail as { upiId?: string; qrCode?: string }).upiId}
                            </span>
                          </li>
                        )}
                    </ul>
                  </div>
                </div>

                {'qrCode' in bankDetail &&
                  (bankDetail as { upiId?: string; qrCode?: string }).qrCode && (
                    <div className="flex w-full shrink-0 flex-col items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-5 md:w-auto">
                      <p className="mb-4 text-[0.78rem] font-bold tracking-[0.08em] text-[#7e8795] uppercase">
                        Scan to Pay
                      </p>
                      <img
                        src={
                          (bankDetail as { upiId?: string; qrCode?: string }).qrCode!.startsWith(
                            'http'
                          )
                            ? (bankDetail as { upiId?: string; qrCode?: string }).qrCode
                            : `${env.API_BASE_URL.replace(/\/+$/, '')}/${(bankDetail as { upiId?: string; qrCode?: string }).qrCode!.replace(/^\/+/, '')}`
                        }
                        alt="QR Code"
                        className="h-44 w-44 rounded-xl border border-gray-300 bg-white object-contain p-2 shadow-sm"
                      />
                    </div>
                  )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center border-t border-gray-200 bg-gray-50 px-6 py-6 text-center sm:px-8">
          <p className="mb-4 text-sm text-gray-600">
            Redirecting to order details in{' '}
            <span className="font-bold text-[#24548b]">{countdown}</span> seconds...
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              className="flex h-11 w-full items-center justify-center bg-[#24548b] px-8 text-base font-medium text-white shadow-sm hover:bg-[#1e4474] sm:w-auto"
              onClick={() => navigate(`/profile?tab=orders&orderId=${order.id}`)}
            >
              Go to Order Details Now
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
            {/* Works signed out, so the buyer can bookmark it or open it on
                another device straight from the confirmation. */}
            <Button
              variant="outline"
              className="flex h-11 w-full items-center justify-center px-8 text-base font-medium sm:w-auto"
              onClick={() => navigate(`/track-order/${encodeURIComponent(order.orderNumber)}`)}
            >
              <Truck className="mr-2 h-5 w-5" />
              Track Order
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
