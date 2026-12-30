import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

type ShopPaginationProps = {
  currentPage: number;
  getHref: (page: number) => string;
  totalPages: number;
};

const VISIBLE_PAGE_WINDOW = 5;

/** The pages around this one, plus the first and the last. */
const buildVisiblePages = (currentPage: number, totalPages: number): number[] => {
  const start = Math.max(
    1,
    Math.min(currentPage - Math.floor(VISIBLE_PAGE_WINDOW / 2), totalPages - VISIBLE_PAGE_WINDOW + 1)
  );
  const around = Array.from({ length: VISIBLE_PAGE_WINDOW }, (_, index) => start + index);
  return [...new Set([1, ...around, totalPages])].filter((page) => page <= totalPages);
};

/**
 * Real links, so Google can reach the later products. Plain <a>, not Link: the list on screen adds
 * the next page to itself, so jumping to a far page inside the app would leave a gap in it.
 */
const ShopPagination = ({ currentPage, getHref, totalPages }: ShopPaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const pages = buildVisiblePages(currentPage, totalPages);

  return (
    <nav aria-label="Product pages" className="mt-6 flex flex-wrap items-center justify-center gap-2">
      {currentPage > 1 ? (
        <Button asChild size="sm" variant="outline">
          <a href={getHref(currentPage - 1)}>
            <ChevronLeft size={16} />
            Prev
          </a>
        </Button>
      ) : null}

      {pages.map((page, index) => (
        <span key={page} className="contents">
          {index > 0 && page - pages[index - 1] > 1 ? <span aria-hidden="true">…</span> : null}
          <Button asChild size="sm" variant={page === currentPage ? 'default' : 'outline'}>
            <a
              href={getHref(page)}
              aria-label={`Page ${page}`}
              aria-current={page === currentPage ? 'page' : undefined}
            >
              {page}
            </a>
          </Button>
        </span>
      ))}

      {currentPage < totalPages ? (
        <Button asChild size="sm" variant="outline">
          <a href={getHref(currentPage + 1)}>
            Next
            <ChevronRight size={16} />
          </a>
        </Button>
      ) : null}
    </nav>
  );
};

export default ShopPagination;
