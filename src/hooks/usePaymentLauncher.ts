'use client';

// Gateway checkout launchers shared by the cart and the "Pay now" page for an order
// that is already placed. Moved out of Cart.tsx unchanged.
import { useVerifyPaymentMutation } from '@/hooks/useCheckout.hooks';
import { whilePaying } from '@/lib/maintenance-watch';
import type { InitiatePaymentResponse, PaymentGateway } from '@/types/payment.types';

export const PAYMENT_METHOD_LABELS: Record<PaymentGateway, string> = {
  cod: 'Cash on Delivery',
  razorpay: 'Razorpay',
  bacs: 'Direct Bank Transfer',
  paytm: 'Paytm',
  payuindia: 'PayU India',
  phonepe: 'PhonePe',
  cashfree: 'Cashfree (UPI, Cards, Netbanking)',
};

export const getCheckoutString = (
  checkoutData: Record<string, unknown>,
  key: string
): string | undefined => {
  const value = checkoutData[key];
  return typeof value === 'string' && value ? value : undefined;
};

export const getCheckoutNumber = (
  checkoutData: Record<string, unknown>,
  key: string
): number | undefined => {
  const value = checkoutData[key];

  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
};

type RazorpayCheckoutResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayCheckoutOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name?: string;
  email?: string;
  contact?: string;
  handler: (response: RazorpayCheckoutResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
};

type PaytmCheckoutConfig = {
  root: string;
  flow: 'DEFAULT';
  data: {
    orderId: string;
    token: string;
    tokenType: 'TXN_TOKEN';
    amount: string;
  };
  merchant: {
    mid: string;
    redirect: boolean;
  };
  handler?: {
    notifyMerchant?: (eventName: string, data: unknown) => void;
  };
};

type PaytmCheckoutJs = {
  init: (config: PaytmCheckoutConfig) => Promise<void>;
  invoke: () => void;
};

type PaytmWindow = {
  CheckoutJS?: PaytmCheckoutJs;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => { open: () => void };
    Paytm?: PaytmWindow;
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget: '_modal' | '_self' }) => Promise<{
        error?: { message?: string };
        redirect?: boolean;
        paymentDetails?: unknown;
      }>;
    };
  }
}

const CASHFREE_SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';

/** `setCheckoutMessage` receives the progress and result lines the cart used to set itself. */
export const usePaymentLauncher = (setCheckoutMessage: (message: string) => void) => {
  const verifyPaymentMutation = useVerifyPaymentMutation();

  const loadRazorpayScript = async (): Promise<boolean> => {
    if (typeof window === 'undefined') {
      return false;
    }

    if (window.Razorpay) {
      return true;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );

    if (existingScript) {
      return new Promise((resolve) => {
        existingScript.addEventListener('load', () => resolve(Boolean(window.Razorpay)), {
          once: true,
        });
        existingScript.addEventListener('error', () => resolve(false), { once: true });
      });
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const loadCashfreeScript = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (window.Cashfree) return true;

    const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${CASHFREE_SDK_URL}"]`);
    if (existingScript) {
      return new Promise((resolve) => {
        existingScript.addEventListener('load', () => resolve(Boolean(window.Cashfree)), { once: true });
        existingScript.addEventListener('error', () => resolve(false), { once: true });
      });
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = CASHFREE_SDK_URL;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Cashfree));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCashfreePayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const loaded = await loadCashfreeScript();
    if (!loaded || !window.Cashfree) {
      throw new Error('Unable to load Cashfree checkout. Please try again.');
    }

    const paymentSessionId = getCheckoutString(paymentResponse.checkoutData, 'paymentSessionId');
    const cfOrderId = getCheckoutString(paymentResponse.checkoutData, 'orderId');
    const mode = getCheckoutString(paymentResponse.checkoutData, 'mode') === 'production' ? 'production' : 'sandbox';

    if (!paymentSessionId || !cfOrderId) {
      throw new Error('Cashfree checkout data is incomplete.');
    }

    const result = await window.Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: '_modal' });
    if (result.error) {
      throw new Error(result.error.message || 'Payment was cancelled.');
    }

    try {
      await verifyPaymentMutation.mutateAsync({ gateway: 'cashfree', payload: { order_id: cfOrderId } });
    } catch (error) {
      // 409: Cashfree hasn't settled it yet (e.g. UPI still processing). The webhook will
      // confirm it shortly, so don't show the buyer a failure.
      if ((error as { status?: number })?.status === 409) {
        setCheckoutMessage(`Order ${orderNumber} placed. Your payment is processing and will be confirmed shortly.`);
        return;
      }
      throw error;
    }

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const loadPaytmScript = async (mid: string): Promise<boolean> => {
    if (typeof window === 'undefined') {
      return false;
    }

    if (window.Paytm?.CheckoutJS) {
      return true;
    }

    const scriptCandidates = [
      `https://securegw.paytm.in/merchantpgpui/checkoutjs/merchants/${mid}.js`,
      `https://securegw-stage.paytm.in/merchantpgpui/checkoutjs/merchants/${mid}.js`,
    ];

    const appendScript = (src: string): Promise<boolean> =>
      new Promise((resolve) => {
        const existingScript = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
        if (existingScript) {
          existingScript.addEventListener(
            'load',
            () => resolve(Boolean(window.Paytm?.CheckoutJS)),
            {
              once: true,
            }
          );
          existingScript.addEventListener('error', () => resolve(false), { once: true });
          return;
        }

        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve(Boolean(window.Paytm?.CheckoutJS));
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });

    for (const scriptSrc of scriptCandidates) {
      const loaded = await appendScript(scriptSrc);
      if (loaded) {
        return true;
      }
    }

    return false;
  };

  const openPayUForm = (checkoutData: Record<string, unknown>): boolean => {
    const action = getCheckoutString(checkoutData, 'action');
    if (!action) {
      return false;
    }

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = action;
    form.target = '_blank';
    form.style.display = 'none';

    Object.entries(checkoutData).forEach(([key, value]) => {
      if (key === 'action' || value === null || typeof value === 'undefined') {
        return;
      }

      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = String(value);
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
    return true;
  };

  const handleRazorpayPayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Unable to load Razorpay checkout. Please try again.');
    }

    const key = getCheckoutString(paymentResponse.checkoutData, 'key');
    const amount = getCheckoutNumber(paymentResponse.checkoutData, 'amount');
    const currency = getCheckoutString(paymentResponse.checkoutData, 'currency');
    const gatewayOrderId = getCheckoutString(paymentResponse.checkoutData, 'order_id');

    if (!key || !amount || !currency || !gatewayOrderId) {
      throw new Error('Razorpay checkout data is incomplete.');
    }

    await new Promise<void>((resolve, reject) => {
      const instance = new window.Razorpay!({
        key,
        amount,
        currency,
        order_id: gatewayOrderId,
        name: getCheckoutString(paymentResponse.checkoutData, 'name') ?? 'Etasi',
        email: getCheckoutString(paymentResponse.checkoutData, 'email'),
        contact: getCheckoutString(paymentResponse.checkoutData, 'contact'),
        handler: (response) => {
          void verifyPaymentMutation
            .mutateAsync({
              gateway: 'razorpay',
              payload: response,
            })
            .then(() => resolve())
            .catch((error: unknown) => reject(error));
        },
        modal: {
          ondismiss: () => {
            reject(new Error('Payment was cancelled.'));
          },
        },
      });

      instance.open();
    });

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const handlePaytmPayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'Payment'
  ): Promise<void> => {
    const mid = getCheckoutString(paymentResponse.checkoutData, 'mid');
    const gatewayOrderId = getCheckoutString(paymentResponse.checkoutData, 'orderId');
    const txnToken = getCheckoutString(paymentResponse.checkoutData, 'txnToken');
    const amount = getCheckoutString(paymentResponse.checkoutData, 'amount');

    if (!mid || !gatewayOrderId || !txnToken || !amount) {
      throw new Error('Paytm checkout data is incomplete.');
    }

    const loaded = await loadPaytmScript(mid);
    if (!loaded || !window.Paytm?.CheckoutJS) {
      throw new Error('Unable to load Paytm checkout.');
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let timeoutId = 0;

      const settle = (callback: () => void) => {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timeoutId);
        callback();
      };

      timeoutId = window.setTimeout(() => {
        settle(() => {
          reject(new Error('Paytm checkout timed out. Please verify payment status.'));
        });
      }, 180000);

      const verify = () => {
        void verifyPaymentMutation
          .mutateAsync({
            gateway: 'paytm',
            payload: { ORDERID: gatewayOrderId },
          })
          .then((verification) => {
            if (!verification.success) {
              settle(() => {
                reject(new Error('Paytm payment was not verified. Please try again.'));
              });
              return;
            }

            settle(() => resolve());
          })
          .catch((error: unknown) => {
            settle(() => reject(error));
          });
      };

      const config: PaytmCheckoutConfig = {
        root: '',
        flow: 'DEFAULT',
        data: {
          orderId: gatewayOrderId,
          token: txnToken,
          tokenType: 'TXN_TOKEN',
          amount,
        },
        merchant: {
          mid,
          redirect: false,
        },
        handler: {
          notifyMerchant: (eventName) => {
            if (eventName === 'APP_CLOSED' || eventName === 'PAYMENT_SUCCESS') {
              verify();
            }
          },
        },
      };

      void window
        .Paytm!.CheckoutJS!.init(config)
        .then(() => {
          window.Paytm!.CheckoutJS!.invoke();
        })
        .catch((error: unknown) => {
          settle(() => reject(error));
        });
    });

    setCheckoutMessage(`${paymentDescriptor} verified for order ${orderNumber}.`);
  };

  const handlePhonePePayment = async (
    orderNumber: string,
    paymentResponse: InitiatePaymentResponse,
    paymentDescriptor: string = 'payment'
  ): Promise<void> => {
    const redirectUrl = getCheckoutString(paymentResponse.checkoutData, 'redirectUrl');
    const merchantOrderId = getCheckoutString(paymentResponse.checkoutData, 'merchantOrderId');

    if (!redirectUrl || !merchantOrderId) {
      throw new Error('PhonePe checkout data is incomplete.');
    }

    setCheckoutMessage(
      `Order ${orderNumber} created. Redirecting to PhonePe to complete the ${paymentDescriptor}.`
    );
    window.location.assign(redirectUrl);
  };

  return {
    handleCashfreePayment: whilePaying(handleCashfreePayment),
    handleRazorpayPayment: whilePaying(handleRazorpayPayment),
    handlePaytmPayment: whilePaying(handlePaytmPayment),
    handlePhonePePayment,
    openPayUForm,
  };
};
