'use client';

import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ChevronRight } from 'lucide-react';

import RichText from '@/components/RichText';
import { handleApiError } from '@/helpers/error.helpers';
import { getPolicyPageMeta, isPolicyPageSlug } from '@/helpers/policy.helpers';
import { usePolicyPageQuery } from '@/hooks/useSettings.hooks';
import type { PolicyPageSlug } from '@/types/settings.types';

const VIDEO_PLAYER =
  /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed|player\.vimeo\.com\/video)\//;

const sanitizePolicyHtml = (html: string): string => {
  if (typeof window === 'undefined') {
    return html;
  }

  const parser = new DOMParser();
  const documentFragment = parser.parseFromString(html, 'text/html');

  documentFragment.querySelectorAll('script, iframe, object, embed').forEach((element) => {
    // YouTube and Vimeo players come from the admin's editor.
    if (element.matches('iframe') && VIDEO_PLAYER.test(element.getAttribute('src') ?? '')) return;
    element.remove();
  });

  documentFragment.querySelectorAll('*').forEach((element) => {
    const attributes = Array.from(element.attributes);

    attributes.forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();

      if (name.startsWith('on')) {
        element.removeAttribute(attribute.name);
        return;
      }

      if (
        (name === 'href' || name === 'src' || name === 'xlink:href') &&
        value.startsWith('javascript:')
      ) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return documentFragment.body.innerHTML;
};

interface PolicyPageProps {
  slug?: PolicyPageSlug;
  /** The saved text, sent with the page when it needs no cleaning. */
  serverContent?: string;
}

const PolicyPage = ({ slug, serverContent }: PolicyPageProps) => {
  const { slug: rawSlug } = useParams<{ slug: string }>();
  const resolvedSlug = slug ?? rawSlug;
  const policySlug = resolvedSlug && isPolicyPageSlug(resolvedSlug) ? resolvedSlug : undefined;
  const policyQuery = usePolicyPageQuery(policySlug, Boolean(policySlug));
  const freshContent = policyQuery.data?.content;
  const policyContent = policyQuery.data ? freshContent : serverContent;
  const sanitizedHtml = useMemo(
    () => (freshContent ? sanitizePolicyHtml(freshContent) : (serverContent ?? '')),
    [freshContent, serverContent]
  );

  if (!policySlug) {
    return (
      <section className="mx-auto w-full max-w-[1200px] px-3 py-6 md:px-4 md:py-8">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          Invalid policy link.
        </div>
      </section>
    );
  }

  const policyMeta = getPolicyPageMeta(policySlug);

  if (!policyContent && (policyQuery.isLoading || policyQuery.isFetching)) {
    return (
      <section className="mx-auto w-full max-w-[1200px] px-3 py-6 md:px-4 md:py-8">
        <div className="space-y-4">
          <div className="h-8 w-40 animate-pulse rounded-md bg-slate-200" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-md bg-slate-200" />
          <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </section>
    );
  }

  if (!policyContent && (policyQuery.isError || !policyQuery.data)) {
    return (
      <section className="mx-auto w-full max-w-[1200px] px-3 py-6 md:px-4 md:py-8">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          {handleApiError(policyQuery.error).message || 'Unable to load this policy right now.'}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[1200px] px-3 py-6 md:px-4 md:py-8">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-[#4e6382]">
          <li>
            <Link to="/" className="hover:text-[#1b4f89]">
              Home
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight size={14} />
          </li>
          <li className="font-medium text-[#1b2f4b]">{policyMeta.title}</li>
        </ol>
      </nav>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8">
        {policyContent?.trim().length ? (
          <RichText html={sanitizedHtml} />
        ) : (
          <p className="text-sm text-slate-600">This policy content is not available yet.</p>
        )}
      </article>
    </section>
  );
};

export default PolicyPage;
