'use client';

// "Pay now" from a Payment Pending email: pay for an order that is already placed.
// Also the rest of a paid order that a change made dearer; it waits on hold.
// Only the buyer's own unpaid orders are offered; anything else (paid, cancelled, not
// theirs) shows a plain message instead of a pay button.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { getAuthPath } from '@/helpers/auth.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { useInitiatePaymentMutation } from '@/hooks/useCheckout.hooks';
import { useMyOrdersQuery } from '@/hooks/useOrders.hooks';
import { usePaymentGatewaysQuery } from '@/hooks/usePayment.hooks';
import { PAYMENT_METHOD_LABELS, usePaymentLauncher } from '@/hooks/usePaymentLauncher';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { isSupportedPaymentGateway, type PaymentGateway } from '@/types/payment.types';

/** cod and bacs settle offline; the server refuses to start an online payment for them. */
const OFFLINE_GATEWAYS: PaymentGateway[] = ['cod', 'bacs'];

const bareOrderNumber = (value: string) => decodeURIComponent(value).trim().replace(/^#/, '');

const thankYouPath = (orderId: number) =>
  `/profile?tab=orders&orderId=${encodeURIComponent(String(orderId))}&thankYou=1`;

const PayOrder = () => {
  const navigate = useNavigate();
  const { orderNumber: rawOrderNumber = '' } = useParams<{ orderNumber: string }>();
  const orderNumber = bareOrderNumber(rawOrderNumber);
  const user = useAppSelector(selectUser);

  const ordersQuery = useMyOrdersQuery({ status: 'pending', page: 1, limit: 100 }, Boolean(user));
  const onHoldQuery = useMyOrdersQuery({ status: 'on_hold', page: 1, limit: 100 }, Boolean(user));
  const gatewaysQuery = usePaymentGatewaysQuery(Boolean(user));
  const initiatePaymentMutation = useInitiatePaymentMutation();

  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { handleCashfreePayment, handleRazorpayPayment, handlePaytmPayment, handlePhonePePayment, openPayUForm } =
    usePaymentLauncher(setMessage);

  const order = useMemo(
    () =>
      [
        ...(ordersQuery.data?.results ?? []),
        ...(onHoldQuery.data?.results ?? []).filter((o) => Number(o.remainingAmount) > 0),
      ].find((o) => bareOrderNumber(o.orderNumber) === orderNumber),
    [ordersQuery.data, onHoldQuery.data, orderNumber]
  );
  const isRemaining = Number(order?.remainingAmount) > 0;

  const gateways = useMemo(
    () =>
      [...(gatewaysQuery.data ?? [])]
        .filter((g) => g.isEnabled && isSupportedPaymentGateway(g.gateway))
        .map((g) => ({ ...g, gateway: g.gateway as PaymentGateway }))
        .filter((g) => !OFFLINE_GATEWAYS.includes(g.gateway))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.gateway.localeCompare(b.gateway)),
    [gatewaysQuery.data]
  );

  // A COD order whose advance token is still unpaid pays the token, not the full total.
  const isCodToken = Boolean(
    order && order.paymentMethod === 'cod' && order.codTokenStatus === 'pending' && order.codTokenAmount
  );
  const amount = !order
    ? '0'
    : isRemaining
      ? order.remainingAmount!
      : isCodToken
        ? order.codTokenAmount!
        : order.total;

  const [chosen, setChosen] = useState<PaymentGateway | null>(null);
  // Default to what the buyer picked at checkout, when that gateway is still on.
  const gateway =
    chosen ??
    gateways.find((g) => g.gateway === order?.paymentMethod)?.gateway ??
    gateways[0]?.gateway ??
    null;

  const handlePay = async () => {
    if (!order || !gateway) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await initiatePaymentMutation.mutateAsync({
        orderId: order.id,
        gateway,
        ...(isCodToken ? { type: 'cod_token' as const } : {}),
      });
      const descriptor = isCodToken ? 'COD token payment' : 'Payment';

      if (gateway === 'phonepe') {
        // Leaves the site; PhonePe returns the buyer to /payment/callback.
        await handlePhonePePayment(order.orderNumber, result, descriptor.toLowerCase());
        return;
      }
      if (gateway === 'payuindia') {
        if (!openPayUForm(result.checkoutData)) throw new Error('PayU checkout data is incomplete.');
        setMessage('Complete the payment in the PayU window that just opened.');
        return;
      }
      if (gateway === 'razorpay') await handleRazorpayPayment(order.orderNumber, result, descriptor);
      else if (gateway === 'cashfree') await handleCashfreePayment(order.orderNumber, result, descriptor);
      else if (gateway === 'paytm') await handlePaytmPayment(order.orderNumber, result, descriptor);
      else throw new Error('This payment method is not available here.');

      navigate(thankYouPath(order.id));
    } catch (err) {
      const apiError = err as { data?: { message?: string }; message?: string };
      setError(apiError?.data?.message || apiError?.message || handleApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const formatAmount = (value: string, currency: string) => {
    try {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(Number(value));
    } catch {
      return `${currency} ${value}`;
    }
  };

  const card = (children: React.ReactNode) => (
    <div className="mx-auto w-full max-w-[560px] px-4 py-10">
      <div className="rounded-[14px] border border-[#e6edf4] bg-white p-6 shadow-sm">{children}</div>
    </div>
  );

  if (!user) {
    return card(
      <>
        <h1 className="text-center text-xl font-semibold text-[#223654]">Pay for order #{orderNumber}</h1>
        <p className="mt-2 text-center text-sm text-[#5f6b7c]">Sign in to the account you ordered with to complete the payment.</p>
        <Button
          type="button"
          className="mt-5 w-full"
          onClick={() => navigate(getAuthPath('login', `/checkout/payment/${encodeURIComponent(orderNumber)}`))}
        >
          Sign in to pay
        </Button>
      </>
    );
  }

  if (ordersQuery.isLoading || onHoldQuery.isLoading || gatewaysQuery.isLoading) {
    return card(
      <div className="flex items-center justify-center py-8 text-sm text-[#657084]">
        <Loader2 size={18} className="mr-2 animate-spin" />
        Loading your order...
      </div>
    );
  }

  if (!order) {
    return card(
      <>
        <h1 className="text-center text-xl font-semibold text-[#223654]">Nothing to pay for order #{orderNumber}</h1>
        <p className="mt-2 text-center text-sm text-[#5f6b7c]">
          This order is already paid or cancelled, or it was placed from a different account.
        </p>
        <Button asChild variant="outline" className="mt-5 w-full">
          <Link to="/profile?tab=orders">View my orders</Link>
        </Button>
      </>
    );
  }

  return card(
    <>
      <h1 className="text-center text-xl font-semibold text-[#223654]">Pay for order #{bareOrderNumber(order.orderNumber)}</h1>
      <p className="mt-1 text-center text-sm text-[#5f6b7c]">
        {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
        {isCodToken ? ' · COD advance token' : ''}
      </p>

      <div className="mt-5 flex items-baseline justify-between rounded-[10px] bg-[#f5f9ff] px-4 py-3">
        <span className="text-sm font-medium text-[#315173]">{isRemaining ? 'Remaining amount' : isCodToken ? 'Token amount' : 'Amount to pay'}</span>
        <span className="text-xl font-bold text-[#223654]">{formatAmount(amount, order.currency)}</span>
      </div>

      {gateways.length === 0 ? (
        <p className="mt-5 text-sm text-[#b45309]">
          Online payment is not available right now. Please try again later or contact support.
        </p>
      ) : (
        <fieldset className="mt-5 space-y-2" disabled={busy}>
          <legend className="mb-2 text-sm font-semibold text-[#223654]">Choose payment method</legend>
          {gateways.map((g) => (
            <label
              key={g.gateway}
              className={`flex cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-sm ${
                gateway === g.gateway ? 'border-[#1f67a9] bg-[#f5f9ff]' : 'border-[#e6edf4]'
              }`}
            >
              <input
                type="radio"
                name="gateway"
                value={g.gateway}
                checked={gateway === g.gateway}
                onChange={() => setChosen(g.gateway)}
              />
              <span className="font-medium text-[#2f343d]">{PAYMENT_METHOD_LABELS[g.gateway]}</span>
            </label>
          ))}
        </fieldset>
      )}

      {error ? <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {message ? <p className="mt-4 rounded-md bg-[#eefbf2] px-3 py-2 text-sm text-[#166534]">{message}</p> : null}

      <Button
        type="button"
        className="mt-5 w-full"
        disabled={busy || !gateway}
        onClick={() => void handlePay()}
      >
        {busy ? 'Starting payment...' : `Pay ${formatAmount(amount, order.currency)}`}
      </Button>
      {isRemaining ? (
        <Button asChild variant="outline" className="mt-2 w-full">
          <Link to={`/profile?tab=orders&orderId=${order.id}`}>Pay by bank transfer instead</Link>
        </Button>
      ) : null}
    </>
  );
};

export default PayOrder;
