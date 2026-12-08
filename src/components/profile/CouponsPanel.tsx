import React from 'react';
import { Link } from 'react-router-dom';

import { TicketPercent } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { NoticeBanner, PanelShell } from './ProfileFormControls';

interface CouponsPanelProps {
  isAuthenticated: boolean;
}

const CouponsPanel: React.FC<CouponsPanelProps> = ({ isAuthenticated }) => {
  return (
    <PanelShell title="Coupons">
      <section className="space-y-4">
        {!isAuthenticated ? (
          <NoticeBanner tone="error" message="Please sign in to manage coupons." />
        ) : (
          <>
            <NoticeBanner
              tone="info"
              message="Cart coupon apply and remove are available now. The current API does not expose a customer coupon list for this panel yet."
            />

            <div className="rounded-[12px] border border-[#e6edf4] bg-white p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f5f9ff] text-[#24548b]">
                    <TicketPercent size={18} />
                  </div>
                  <div>
                    <h3 className="text-[1rem] font-semibold text-[#2f343d]">
                      Apply coupons in cart
                    </h3>
                    <p className="mt-1 text-[0.9rem] text-[#7e8795]">
                      You can enter a coupon code during checkout from the cart page. Any applied
                      discount is stored on the cart and carried into order placement.
                    </p>
                  </div>
                </div>

                <Button asChild>
                  <Link to="/cart">Open cart</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </PanelShell>
  );
};

export default CouponsPanel;
