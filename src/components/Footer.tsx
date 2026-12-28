import React, { useContext, useState } from 'react';

import { Mail, User } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import StoreLogo from '@/components/StoreLogo';
import { ShopContactContext, SocialLinksContext, type SocialName } from '@/components/shop-contact';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { EMAIL_REGEX, normalizeEmail, normalizeEmailInput } from '@/helpers/contact.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { getPolicyPageMeta, getPolicyPagePath } from '@/helpers/policy.helpers';
import { useSubscribeNewsletterMutation } from '@/store/api/newsletterApi';
import { policyPageSlugValues } from '@/types/settings.types';

const payment = '/assets/payment.webp';

const quickLinks = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: SHOP_PATH },
  { label: 'Categories', to: '/categories' },
  { label: 'Brands', to: '/brands' },
  { label: 'About Us', to: '/about-us' },
  { label: 'Contact', to: '/contact' },
  { label: 'On Sale', to: '/on-sale' },
  { label: 'New Arrivals', to: `${SHOP_PATH}?sortBy=createdAt:desc` },
  { label: 'Deal Of The Day', to: '/deal-of-the-day' },
];

const policyLinks = policyPageSlugValues
  .filter((slug) => slug !== 'legal-pages')
  .map((slug) => ({
    label: getPolicyPageMeta(slug).title,
    to: getPolicyPagePath(slug),
  }));

const socialItems: {
  label: string;
  name: SocialName;
  viewBox: string;
  path: string;
  iconClassName: string;
}[] = [
  {
    label: 'Facebook',
    name: 'facebook',
    viewBox: '0 0 24 24',
    path: 'M22.675 0h-21.35C.597 0 0 .597 0 1.326v21.348C0 23.403.597 24 1.326 24h11.495v-9.294H9.692v-3.622h3.129V8.413c0-3.1 1.894-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.312h3.587l-.467 3.622h-3.12V24h6.116C23.403 24 24 23.403 24 22.674V1.326C24 .597 23.403 0 22.675 0z',
    iconClassName: 'text-[#1877F2]',
  },
  {
    label: 'Instagram',
    name: 'instagram',
    viewBox: '0 0 24 24',
    path: 'M7.75 2C4.57 2 2 4.57 2 7.75v8.5C2 19.43 4.57 22 7.75 22h8.5C19.43 22 22 19.43 22 16.25v-8.5C22 4.57 19.43 2 16.25 2h-8.5ZM7.75 4h8.5A3.75 3.75 0 0 1 20 7.75v8.5A3.75 3.75 0 0 1 16.25 20h-8.5A3.75 3.75 0 0 1 4 16.25v-8.5A3.75 3.75 0 0 1 7.75 4Zm9.5 1.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
    iconClassName: 'text-[#E1306C]',
  },
  {
    label: 'X',
    name: 'x',
    viewBox: '0 0 24 24',
    path: 'M18.901 1.153h3.68l-8.04 9.188 9.458 12.506H16.6l-5.8-7.584-6.639 7.584H.48l8.6-9.83L0 1.154h7.594l5.243 6.932L18.901 1.153Zm-1.291 19.468h2.039L6.486 3.24H4.298L17.61 20.621Z',
    iconClassName: 'text-black',
  },
  {
    label: 'YouTube',
    name: 'youtube',
    viewBox: '0 0 24 24',
    path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    iconClassName: 'text-[#FF0000]',
  },
  {
    label: 'LinkedIn',
    name: 'linkedin',
    viewBox: '0 0 24 24',
    path: 'M22.23 0H1.77C.8 0 0 .77 0 1.72v20.56C0 23.23.8 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.2 0 22.23 0zM7.12 20.45H3.56V9h3.56v11.45zM5.34 7.58c-1.14 0-2.06-.92-2.06-2.06 0-1.14.92-2.06 2.06-2.06 1.14 0 2.06.92 2.06 2.06 0 1.14-.92 2.06-2.06 2.06zM20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67h-3.56V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29z',
    iconClassName: 'text-[#0A66C2]',
  },
];

const Footer: React.FC = () => {
  const contact = useContext(ShopContactContext);
  const social = useContext(SocialLinksContext);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMessage, setNewsletterMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [subscribeNewsletter, subscribeNewsletterState] = useSubscribeNewsletterMutation();

  const handleNewsletterSubscribe = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = normalizeEmail(newsletterEmail);

    if (!email) {
      setNewsletterMessage({
        tone: 'error',
        text: 'Email address is required.',
      });
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      setNewsletterMessage({
        tone: 'error',
        text: 'Enter a valid email address.',
      });
      return;
    }

    setNewsletterMessage(null);

    try {
      await subscribeNewsletter({ email }).unwrap();
      setNewsletterEmail('');
      setNewsletterMessage({
        tone: 'success',
        text: 'Thanks for subscribing to our newsletter.',
      });
    } catch (error) {
      const parsedError = handleApiError(error);
      setNewsletterMessage({
        tone: 'error',
        text: parsedError.message || 'Unable to subscribe right now.',
      });
    }
  };

  return (
    <footer className="mt-auto text-white">
      <div className="bg-[#134d73] px-5 pt-8 md:px-10 lg:px-12">
        <div className="w-full">
          <div className="grid gap-9 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-3">
              <PrefetchLink to="/" className="inline-block">
                <StoreLogo className="h-16 w-auto object-contain" />
              </PrefetchLink>
              <h3 className="mt-6 text-base font-semibold uppercase md:text-lg">
                Download Our App
              </h3>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://apps.apple.com/in/app/printer-point/id6746347546"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block overflow-hidden rounded-md"
                >
                  <img
                    src="/assets/app-store-badge.png"
                    alt="Download on the App Store"
                    className="h-14 w-auto object-contain"
                    loading="lazy"
                  />
                </a>
                <a
                  href="https://play.google.com/store/apps/details?id=printerpoint.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block overflow-hidden rounded-md"
                >
                  <img
                    src="/assets/google-play-badge.png"
                    alt="Get it on Google Play"
                    className="h-14 w-auto object-contain"
                    loading="lazy"
                  />
                </a>
              </div>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-base font-bold uppercase md:text-lg">Useful Links</h3>
              <ul className="mt-3 space-y-1">
                {quickLinks.map((link) => (
                  <li key={link.label}>
                    <PrefetchLink
                      to={link.to}
                      className="text-sm font-semibold text-white/95 transition-colors hover:text-white"
                    >
                      {link.label}
                    </PrefetchLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-base font-bold uppercase md:text-lg">Policy</h3>
              <ul className="mt-3 space-y-1">
                {policyLinks.map((link) => (
                  <li key={link.label}>
                    <PrefetchLink
                      to={link.to}
                      className="text-sm font-semibold text-white/95 transition-colors hover:text-white"
                    >
                      {link.label}
                    </PrefetchLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-base font-bold uppercase md:text-lg">Newsletter</h3>
              <p className="mt-3 text-sm text-white/95">
                Subscribe to our new channel to get latest updates
              </p>
              <form
                className="mt-4 flex items-center overflow-hidden rounded-md border border-white/10 bg-[#2a5c7d] md:max-xl:flex-col md:max-xl:items-stretch"
                onSubmit={(event) => {
                  void handleNewsletterSubscribe(event);
                }}
              >
                <input
                  type="email"
                  placeholder="Your Email Address"
                  value={newsletterEmail}
                  onChange={(event) => setNewsletterEmail(normalizeEmailInput(event.target.value))}
                  className="h-10 w-full min-w-0 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/60"
                />
                <button
                  type="submit"
                  disabled={subscribeNewsletterState.isLoading}
                  className="h-10 shrink-0 rounded-l-md bg-white px-4 text-sm md:max-xl:rounded-none font-semibold text-black transition-colors hover:bg-white/90"
                >
                  {subscribeNewsletterState.isLoading ? 'Subscribing...' : 'Subscribe'}
                </button>
              </form>
              {newsletterMessage ? (
                <p
                  className={
                    newsletterMessage.tone === 'success'
                      ? 'mt-2 text-xs text-emerald-200'
                      : 'mt-2 text-xs text-rose-200'
                  }
                >
                  {newsletterMessage.text}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-12">
            <div className="hidden md:col-span-3 md:block" />

            <div className="md:col-span-9">
              <div className="border-t border-white/20 py-3">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-white/95">
                    {contact.email && (
                      <a
                        href={`mailto:${contact.email}`}
                        className="inline-flex items-center gap-3 hover:text-white"
                      >
                        <Mail size={18} />
                        <span>{contact.email}</span>
                      </a>
                    )}
                    <PrefetchLink
                      to="/contact"
                      className="inline-flex items-center gap-3 hover:text-white"
                    >
                      <User size={18} />
                      <span>Support ticket</span>
                    </PrefetchLink>
                  </div>
                  <div className="flex items-center gap-1.5 md:justify-end">
                    {socialItems
                      .filter(({ name }) => social[name])
                      .map(({ label, name, viewBox, path, iconClassName }) => (
                        <a
                          key={label}
                          href={social[name]}
                          aria-label={label}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm transition-transform hover:scale-105"
                        >
                          <svg
                            viewBox={viewBox}
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 fill-current ${iconClassName}`}
                          >
                            <path d={path} />
                          </svg>
                        </a>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#245879] px-5 py-2 md:px-10 lg:px-12">
        <div className="flex w-full flex-col items-center justify-between gap-4 md:flex-row">
          <p className="text-xs text-white/95 md:text-sm">
            Copyright &copy; {new Date().getFullYear()} - PrinterPoint.co.in. - All Rights Reserved
          </p>

          <div className="flex items-center">
            <img
              src={payment}
              alt="Accepted payment methods"
              className="h-5 w-auto object-contain md:h-6"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
