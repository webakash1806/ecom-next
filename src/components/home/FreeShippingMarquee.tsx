import { Truck } from 'lucide-react';

import './free-shipping-marquee.css';

const MARQUEE_REPEAT_ITEMS = Array.from({ length: 6 }, (_, index) => index);

const FreeShippingMarquee = () => {
  return (
    <section className="w-full">
      <div className="free-shipping-marquee border-primary/30 bg-primary text-primary-foreground rounded-md border">
        <div
          className="free-shipping-marquee__track"
          aria-label="Free shipping charge announcement"
        >
          {MARQUEE_REPEAT_ITEMS.map((index) => (
            <div key={`free-shipping-a-${index}`} className="free-shipping-marquee__item">
              <Truck size={14} />
              <span>Free shipping charge</span>
            </div>
          ))}
          {MARQUEE_REPEAT_ITEMS.map((index) => (
            <div key={`free-shipping-b-${index}`} className="free-shipping-marquee__item">
              <Truck size={14} />
              <span>Free shipping charge</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FreeShippingMarquee;
