'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { handleApiError } from '@/helpers/error.helpers';
import { useVerifyPaymentMutation } from '@/store/api/paymentApi';

type VerificationState = 'loading' | 'success' | 'failed';

const getOrderThankYouPath = (orderId: number): string =>
  `/profile?tab=orders&orderId=${encodeURIComponent(String(orderId))}&thankYou=1`;

const PaymentCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [triggerVerifyPayment, verifyPaymentMutation] = useVerifyPaymentMutation();
  const gateway = searchParams.get('gateway') === 'cashfree' ? 'cashfree' : 'phonepe';
  const gatewayLabel = gateway === 'cashfree' ? 'Cashfree' : 'PhonePe';
  const reference =
    searchParams.get(gateway === 'cashfree' ? 'order_id' : 'merchantOrderId')?.trim() ?? '';
  const hasAttemptedVerificationRef = useRef(false);

  const verificationState = useMemo<VerificationState>(() => {
    if (!reference) {
      return 'failed';
    }

    if (verifyPaymentMutation.isLoading || verifyPaymentMutation.isUninitialized) {
      return 'loading';
    }

    if (verifyPaymentMutation.isSuccess && verifyPaymentMutation.data?.success) {
      return 'success';
    }

    return 'failed';
  }, [
    reference,
    verifyPaymentMutation.data?.success,
    verifyPaymentMutation.isLoading,
    verifyPaymentMutation.isSuccess,
    verifyPaymentMutation.isUninitialized,
  ]);

  const message = useMemo(() => {
    if (!reference) {
      return `${gatewayLabel} callback is missing the order reference.`;
    }

    if (verifyPaymentMutation.isLoading || verifyPaymentMutation.isUninitialized) {
      return `Verifying your ${gatewayLabel} payment...`;
    }

    if (verifyPaymentMutation.isError) {
      return (
        handleApiError(verifyPaymentMutation.error).message ||
        `Unable to verify the ${gatewayLabel} payment.`
      );
    }

    if (verifyPaymentMutation.data?.success) {
      return `${gatewayLabel} payment verified successfully.`;
    }

    return `${gatewayLabel} payment was not confirmed yet. Please retry in a moment.`;
  }, [
    gatewayLabel,
    reference,
    verifyPaymentMutation.data?.success,
    verifyPaymentMutation.error,
    verifyPaymentMutation.isError,
    verifyPaymentMutation.isLoading,
    verifyPaymentMutation.isUninitialized,
  ]);

  const verifiedOrderId =
    verificationState === 'loading' ? null : (verifyPaymentMutation.data?.orderId ?? null);

  useEffect(() => {
    if (!reference || hasAttemptedVerificationRef.current) {
      return;
    }

    hasAttemptedVerificationRef.current = true;
    void triggerVerifyPayment({
      gateway,
      payload: gateway === 'cashfree' ? { order_id: reference } : { merchantOrderId: reference },
    });
  }, [gateway, reference, triggerVerifyPayment]);

  return (
    <section className="bg-[#eef0f6] px-4 py-10 md:px-6 md:py-16">
      <div className="mx-auto max-w-[720px]">
        <div className="rounded-2xl border border-[#d7dfed] bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col items-center text-center">
            <span
              className={`inline-flex h-16 w-16 items-center justify-center rounded-full ${
                verificationState === 'success'
                  ? 'bg-emerald-50 text-emerald-600'
                  : verificationState === 'failed'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-[#eef5ff] text-[#1f5f9f]'
              }`}
            >
              {verificationState === 'success' ? (
                <CheckCircle2 className="h-8 w-8" />
              ) : verificationState === 'failed' ? (
                <XCircle className="h-8 w-8" />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin" />
              )}
            </span>

            <h1 className="mt-5 text-2xl font-semibold text-[#24364f] md:text-3xl">
              {verificationState === 'success'
                ? 'Payment Complete'
                : verificationState === 'failed'
                  ? 'Verification Needed'
                  : 'Processing Payment'}
            </h1>

            <p className="mt-3 max-w-[520px] text-sm leading-6 text-[#5a6d88] md:text-base">
              {message}
            </p>

            {reference ? (
              <p className="mt-4 rounded-full border border-[#d7dfed] bg-[#f8fbff] px-4 py-2 text-xs font-semibold tracking-[0.04em] text-[#34537a] md:text-sm">
                Payment reference: {reference}
              </p>
            ) : null}

            {verifiedOrderId ? (
              <p className="mt-3 text-sm font-medium text-[#34537a]">Order ID: {verifiedOrderId}</p>
            ) : null}

            <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              {verificationState === 'failed' ? (
                <Button
                  type="button"
                  onClick={() => {
                    void triggerVerifyPayment({
                      gateway,
                      payload:
                        gateway === 'cashfree' ? { order_id: reference } : { merchantOrderId: reference },
                    });
                  }}
                  disabled={verifyPaymentMutation.isLoading || !reference}
                >
                  {verifyPaymentMutation.isLoading ? 'Retrying...' : 'Retry Verification'}
                </Button>
              ) : null}

              <Button
                type="button"
                variant={verificationState === 'success' ? 'default' : 'outline'}
                onClick={() =>
                  navigate(
                    verifiedOrderId ? getOrderThankYouPath(verifiedOrderId) : '/profile?tab=orders'
                  )
                }
              >
                Go to My Orders
              </Button>

              <Button type="button" variant="outline" onClick={() => navigate('/cart')}>
                Return to Cart
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PaymentCallback;
