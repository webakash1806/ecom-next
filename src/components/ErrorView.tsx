'use client';

import { useContext, useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';

import { Loader2, Mail, Phone } from 'lucide-react';

import { ShopContactContext, showNumber } from '@/components/shop-contact';
import { Button, buttonVariants } from '@/components/ui/button';
import { getApiErrorStatus, handleApiError } from '@/helpers/error.helpers';
import { doesShopAnswer, isOffline } from '@/lib/connection';
import { PageLoadError, isLoadFailure } from '@/lib/lazy';
import { HELP_TEXT, PROBLEMS, type Problem, printerPicture } from '@/lib/problems';
import { cn } from '@/lib/utils';

const problemOf = (error: unknown): Problem => {
  if (error instanceof PageLoadError) return error.problem;
  if (isLoadFailure(error)) return isOffline() ? 'offline' : 'missing';
  if ((error as { status?: unknown } | undefined)?.status === 'FETCH_ERROR') {
    return isOffline() ? 'offline' : 'silent';
  }
  return (getApiErrorStatus(error) ?? 0) >= 500 ? 'failing' : 'fault';
};

const LINK = 'h-11 px-4 text-[0.95rem] md:h-10 md:text-sm';

/** The shop's numbers and email, written out, so they can also be copied. */
const ContactLinks = () => {
  const { phone, whatsapp, email } = useContext(ShopContactContext);
  if (!phone && !whatsapp && !email) return null;
  const look = cn(buttonVariants({ variant: 'outline' }), LINK);
  return (
    <div className="mt-8">
      <p className="text-sm font-medium text-[#46515f]">{HELP_TEXT}</p>
      <div className="mt-3 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap">
        {phone ? (
          <a href={`tel:${phone}`} className={look}>
            <Phone aria-hidden />
            Call {showNumber(phone)}
          </a>
        ) : null}
        {whatsapp ? (
          <a
            href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className={look}
          >
            <FaWhatsapp aria-hidden className="text-[#1a8f4a]" />
            WhatsApp {showNumber(whatsapp)}
          </a>
        ) : null}
        {email ? (
          <a href={`mailto:${email}`} className={look}>
            <Mail aria-hidden />
            {email}
          </a>
        ) : null}
      </div>
    </div>
  );
};

/**
 * What went wrong, the real reason, and how to reach the shop. With `title`, for one part of a page:
 * small, without the picture.
 */
const ErrorView = ({
  error,
  title,
  onRetry,
}: {
  error: unknown;
  /** What could not be loaded, e.g. "We couldn't load the products". */
  title?: string;
  /** Without it the page reloads. */
  onRetry?: () => void;
}) => {
  const problem = problemOf(error);
  const about = PROBLEMS[problem];
  const status = getApiErrorStatus(error) ?? 0;
  const text = status >= 400 && status < 500 ? handleApiError(error).message : about.text;
  const [isChecking, setIsChecking] = useState(false);

  const tryAgain = async () => {
    if (onRetry) return onRetry();
    setIsChecking(true);
    // Without an answer a reload would only lose this page.
    const [answers] = await Promise.all([
      doesShopAnswer(),
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
    if (answers) window.location.reload();
    else setIsChecking(false);
  };

  const latest = useRef(tryAgain);
  useEffect(() => {
    latest.current = tryAgain;
  });
  useEffect(() => {
    if (problem !== 'offline') return;
    const retry = () => void latest.current();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [problem]);

  return (
    <section className={cn('bg-white px-5 text-center', title ? 'rounded-[8px] py-8' : 'py-10 md:py-14')}>
      {title ? null : (
        <div
          className="mx-auto w-full max-w-[300px] md:max-w-[340px]"
          dangerouslySetInnerHTML={{ __html: printerPicture(about.sign) }}
        />
      )}
      <div role="alert">
        {title ? (
          <h2 className="text-lg font-semibold text-balance text-[#23272e]">{title}</h2>
        ) : (
          <h1 className="mt-7 text-[1.65rem] leading-tight font-semibold tracking-tight text-balance text-[#23272e] md:text-[2.1rem]">
            {about.title}
          </h1>
        )}
        <p
          className={cn(
            'mx-auto max-w-[35em] text-balance text-[#46515f]',
            title ? 'mt-1.5 text-[0.95rem]' : 'mt-3 text-[1.05rem]'
          )}
        >
          {title && text === about.text ? `${about.title}. ${text}` : text}
        </p>
      </div>
      <Button className={cn('mt-5', LINK)} disabled={isChecking} onClick={() => void tryAgain()}>
        {isChecking ? <Loader2 aria-hidden className="animate-spin" /> : null}
        Try again
      </Button>
      <ContactLinks />
    </section>
  );
};

export default ErrorView;
