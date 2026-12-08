import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

type ShopPaginationProps = {
  currentPage: number;
  isDisabled?: boolean;
  onPageChange: (page: number) => void;
  totalPages: number;
};

const VISIBLE_PAGE_WINDOW = 5;

const buildVisiblePages = (currentPage: number, totalPages: number): number[] => {
  if (totalPages <= 0) {
    return [];
  }

  const halfWindow = Math.floor(VISIBLE_PAGE_WINDOW / 2);
  let start = Math.max(1, currentPage - halfWindow);
  const end = Math.min(totalPages, start + VISIBLE_PAGE_WINDOW - 1);

  if (end - start + 1 < VISIBLE_PAGE_WINDOW) {
    start = Math.max(1, end - VISIBLE_PAGE_WINDOW + 1);
  }

  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};

const ShopPagination = ({
  currentPage,
  isDisabled = false,
  onPageChange,
  totalPages,
}: ShopPaginationProps) => {
  if (totalPages <= 1) {
    return null;
  }

  const visiblePages = buildVisiblePages(currentPage, totalPages);
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  return (
    <nav
      aria-label="Product pagination"
      className="mt-6 flex flex-wrap items-center justify-center gap-2"
    >
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={!canGoPrevious || isDisabled}
      >
        <ChevronLeft size={16} />
        Prev
      </Button>

      {visiblePages.map((page) => (
        <Button
          key={page}
          type="button"
          size="sm"
          variant={page === currentPage ? 'default' : 'outline'}
          onClick={() => onPageChange(page)}
          disabled={isDisabled}
          aria-current={page === currentPage ? 'page' : undefined}
        >
          {page}
        </Button>
      ))}

      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={!canGoNext || isDisabled}
      >
        Next
        <ChevronRight size={16} />
      </Button>
    </nav>
  );
};

export default ShopPagination;
