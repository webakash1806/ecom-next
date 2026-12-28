'use client';

import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ChevronRight } from 'lucide-react';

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
          <div
            className="max-w-none text-sm leading-7 text-slate-700 [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-200 [&_blockquote]:pl-4 [&_a]:text-[#1f5f99] [&_a]:underline [&_a]:underline-offset-2 [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-2 [&_h4]:text-base [&_h4]:font-semibold [&_h5]:mt-3 [&_h5]:mb-2 [&_h5]:font-semibold [&_h6]:mt-3 [&_h6]:mb-2 [&_h6]:text-xs [&_h6]:font-semibold [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p]:my-3 [&_strong]:font-semibold [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:border [&_table]:border-slate-200 max-md:[&_table]:block max-md:[&_table]:overflow-x-auto [&_td]:border [&_td]:border-slate-200 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : (
          <p className="text-sm text-slate-600">This policy content is not available yet.</p>
        )}
      </article>
    </section>
  );
};

export default PolicyPage;
