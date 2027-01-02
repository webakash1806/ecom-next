'use client';

import { Link } from 'react-router-dom';

import HomeLayout from '@/Layout/HomeLayout';
import { buttonVariants } from '@/components/ui/button';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { printerPicture } from '@/lib/problems';
import { cn } from '@/lib/utils';

const PICTURE = printerPicture(
  '<text x="180" y="274" text-anchor="middle" font-size="46" font-weight="600" fill="#30353d">404</text>'
);

const BUTTON = 'h-12 px-5 text-base md:h-12 md:text-base';

const NotFound = () => (
  <HomeLayout>
    <section className="bg-white px-6 py-10 text-center md:py-14">
      <div
        className="mx-auto w-full max-w-[380px]"
        dangerouslySetInnerHTML={{ __html: PICTURE }}
      />
      <h1 className="mt-8 text-[1.65rem] leading-tight font-semibold tracking-tight text-balance text-[#23272e] md:text-[2.1rem]">
        Page not found
      </h1>
      <p className="mx-auto mt-3 max-w-[35em] text-[1.05rem] text-balance text-[#46515f]">
        This page may have moved, or the link may be wrong. Search for the product above, or start
        from one of these pages.
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to={SHOP_PATH} className={cn(buttonVariants(), BUTTON)}>
          Browse all products
        </Link>
        <Link to="/" className={cn(buttonVariants({ variant: 'outline' }), BUTTON)}>
          Go to home page
        </Link>
        <Link to="/contact" className={cn(buttonVariants({ variant: 'outline' }), BUTTON)}>
          Contact us
        </Link>
      </div>
    </section>
  </HomeLayout>
);

export default NotFound;
