import type { ComponentType } from 'react';

import { BadgeCheck, RotateCcw, ShieldCheck, Zap } from 'lucide-react';

type HighlightItem = {
  description: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
};

const HIGHLIGHT_ITEMS: HighlightItem[] = [
  {
    title: 'Fast Delivery',
    description: 'Express shipping to your door',
    icon: Zap,
  },
  {
    title: 'Safe Payment',
    description: '100% encrypted checkout',
    icon: ShieldCheck,
  },
  {
    title: 'Warranty Support',
    description: 'Warranty as per company policy',
    icon: RotateCcw,
  },
  {
    title: '100% Authentic',
    description: 'Official brand warranties',
    icon: BadgeCheck,
  },
];

const ServiceHighlights = () => {
  return (
    <section className="w-full bg-[#eff1f5] px-4 py-5 md:px-6 md:py-6 lg:px-5 lg:py-5">
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHT_ITEMS.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.title}
              className="rounded-xl border border-[#e5e7eb] bg-[#f3f4f7] px-5 py-6 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
            >
              <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#eceff5] text-[#2563eb]">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="text-[15px] font-semibold text-[#111827]">{item.title}</h3>
              <p className="mt-1 text-xs text-[#64748b]">{item.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
};

export default ServiceHighlights;
