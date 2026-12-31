'use client';

import { Link } from 'react-router-dom';

import HomeLayout from '@/Layout/HomeLayout';
import { buttonVariants } from '@/components/ui/button';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { cn } from '@/lib/utils';

const CUBES = [
  { x: 0, y: 0, color: '#30353d' },
  { x: -17.3, y: 10, color: '#f5c800' },
  { x: 17.3, y: 10, color: '#12a5e0' },
  { x: 0, y: 20, color: '#e5127d' },
];

/** The printer and cubes of the maintenance page's drawing, printing a page that says 404. */
const Picture = () => (
  <svg viewBox="36 104 348 236" aria-hidden="true" className="mx-auto h-auto w-full max-w-[380px]">
    <path d="M122 112h116v60H122z" fill="#fff" stroke="#c6ced8" strokeWidth="3" />
    <rect x="80" y="166" width="200" height="102" rx="12" fill="#dde3ea" />
    <path d="M92 166h176a12 12 0 0 1 12 12v12H80v-12a12 12 0 0 1 12-12z" fill="#a9b4c1" />
    <circle cx="246" cy="178" r="4" fill="#12a5e0" />
    <circle cx="260" cy="178" r="4" fill="#f5c800" />
    <rect x="40" y="268" width="340" height="13" rx="6.5" fill="#8b97a5" />
    <rect x="108" y="204" width="144" height="11" rx="5.5" fill="#566373" />
    <path d="M120 210h120v126H120z" fill="#fff" stroke="#c6ced8" strokeWidth="3" />
    <text x="180" y="274" textAnchor="middle" fontSize="46" fontWeight="600" fill="#30353d">
      404
    </text>
    <rect x="136" y="292" width="26" height="12" rx="2" fill="#12a5e0" />
    <rect x="167" y="292" width="26" height="12" rx="2" fill="#e5127d" />
    <rect x="198" y="292" width="26" height="12" rx="2" fill="#f5c800" />
    <path d="M136 316h88" stroke="#d5dbe2" strokeWidth="3.5" />
    <g transform="translate(330 224) scale(.88)">
      {CUBES.map(({ x, y, color }) => (
        <g key={color} transform={`translate(${x} ${y})`}>
          <path fill={color} d="M0-10 17.3 0v20L0 30l-17.3-10V0z" />
          <path fill="#fff" opacity=".28" d="M0-10 17.3 0 0 10-17.3 0z" />
          <path opacity=".16" d="M17.3 0v20L0 30V10z" />
        </g>
      ))}
    </g>
  </svg>
);

const BUTTON = 'h-12 px-5 text-base md:h-12 md:text-base';

const NotFound = () => (
  <HomeLayout>
    <section className="bg-white px-6 py-10 text-center md:py-14">
      <Picture />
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
