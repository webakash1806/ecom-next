import React from 'react';
import { Link } from 'react-router-dom';

import { Check, Copy, Loader2, TicketPercent } from 'lucide-react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { handleApiError } from '@/helpers/error.helpers';
import { appApi } from '@/store/api/appApi';

import { NoticeBanner, PanelShell } from './ProfileFormControls';

const couponSchema = z.object({
  code: z.string(),
  description: z.string().nullable(),
  discountType: z.enum(['percentage', 'fixed_amount']),
  discountValue: z.string(),
  maxDiscountAmount: z.string().nullable(),
  minimumOrderAmount: z.string().nullable(),
  expiresAt: z.string().nullable(),
  isRestricted: z.boolean(),
});
type AvailableCoupon = z.infer<typeof couponSchema>;

const couponsApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getAvailableCoupons: builder.query<AvailableCoupon[], void>({
      query: () => ({
        url: '/cart/coupons',
        method: 'GET',
        schema: z.array(couponSchema),
        responseLabel: 'available coupons',
      }),
    }),
  }),
});

const rupees = (value: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value));

const discountLabel = (c: AvailableCoupon) =>
  c.discountType === 'percentage'
    ? `${Number(c.discountValue)}% OFF${c.maxDiscountAmount ? ` up to ${rupees(c.maxDiscountAmount)}` : ''}`
    : `${rupees(c.discountValue)} OFF`;

interface CouponsPanelProps {
  isAuthenticated: boolean;
}

const CouponsPanel: React.FC<CouponsPanelProps> = ({ isAuthenticated }) => {
  const {
    data: coupons = [],
    isLoading,
    isError,
    error,
  } = couponsApi.useGetAvailableCouponsQuery(undefined, { skip: !isAuthenticated });
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(
        () => setCopiedCode((current) => (current === code ? null : current)),
        2000
      );
    } catch {
      // Clipboard blocked (old browser / insecure origin) - the code is on screen to type.
    }
  };

  return (
    <PanelShell title="Coupons">
      <section className="space-y-4">
        {!isAuthenticated ? (
          <NoticeBanner tone="error" message="Please sign in to see your coupons." />
        ) : isLoading ? (
          <div className="flex min-h-[160px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
            <Loader2 size={18} className="mr-2 animate-spin" />
            Loading coupons...
          </div>
        ) : isError ? (
          <NoticeBanner tone="error" message={handleApiError(error).message} />
        ) : coupons.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
            <h3 className="text-[1rem] font-semibold text-[#2f343d]">No coupons right now</h3>
            <p className="mt-1 text-[0.9rem] text-[#7e8795]">
              New offers will show up here when they are available.
            </p>
          </div>
        ) : (
          <>
            <p className="text-[0.9rem] text-[#7e8795]">
              Copy a code and apply it on the{' '}
              <Link to="/cart" className="font-medium text-[#1f6fbf] underline">
                cart page
              </Link>
              .
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {coupons.map((coupon) => (
                <article
                  key={coupon.code}
                  className="flex flex-col gap-3 rounded-[12px] border border-[#e6edf4] bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f5f9ff] text-[#24548b]">
                      <TicketPercent size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[1rem] font-semibold text-[#2f343d]">
                        {discountLabel(coupon)}
                      </p>
                      {coupon.description ? (
                        <p className="mt-0.5 text-[0.88rem] text-[#5f6b7c]">{coupon.description}</p>
                      ) : null}
                      <ul className="mt-2 space-y-0.5 text-[0.8rem] text-[#7e8795]">
                        {coupon.minimumOrderAmount ? (
                          <li>Min. order {rupees(coupon.minimumOrderAmount)}</li>
                        ) : null}
                        {coupon.isRestricted ? <li>Valid on selected products only</li> : null}
                        {coupon.expiresAt ? (
                          <li>
                            Valid till{' '}
                            {new Date(coupon.expiresAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </li>
                        ) : null}
                      </ul>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[8px] border border-dashed border-[#9db8d8] bg-[#f8fbff] px-3 py-2">
                    <span className="truncate font-mono text-[0.95rem] font-semibold tracking-wider text-[#223654]">
                      {coupon.code}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => void copyCode(coupon.code)}
                    >
                      {copiedCode === coupon.code ? (
                        <>
                          <Check size={14} className="mr-1" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} className="mr-1" /> Copy
                        </>
                      )}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </PanelShell>
  );
};

export default CouponsPanel;
