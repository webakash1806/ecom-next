import React from 'react';
import { Link } from 'react-router-dom';

import { Heart, Loader2, RefreshCw, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { useToggleWishlistMutation, useWishlistQuery } from '@/hooks/useWishlist.hooks';

import { NoticeBanner, PanelShell } from './ProfileFormControls';

const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';

const FALLBACK_IMAGE = productPlaceholderImage;
const PAGE_SIZE = 8;
const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const toPriceNumber = (value: string | null): number | null => {
  if (value === null) {
    return null;
  }

  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const formatCurrency = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `Rs ${value.toFixed(2)}`;
  }
};

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return DATE_FORMATTER.format(parsed);
};

interface WishlistPanelProps {
  isAuthenticated: boolean;
}

const WishlistPanel: React.FC<WishlistPanelProps> = ({ isAuthenticated }) => {
  const [page, setPage] = React.useState(1);
  const [actionNotice, setActionNotice] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const wishlistQuery = useWishlistQuery({ page, limit: PAGE_SIZE }, isAuthenticated);
  const toggleWishlistMutation = useToggleWishlistMutation();
  const wishlist = wishlistQuery.data;
  const items = wishlist?.results ?? [];
  const pendingProductId =
    toggleWishlistMutation.isPending &&
    typeof toggleWishlistMutation.variables?.productId === 'number'
      ? toggleWishlistMutation.variables.productId
      : null;

  const handleRemove = async (productId: number) => {
    setActionNotice(null);

    try {
      const result = await toggleWishlistMutation.mutateAsync({ productId });
      setActionNotice({
        tone: 'success',
        message: result.wishlisted ? 'Item added to wishlist.' : 'Item removed from wishlist.',
      });

      if (!result.wishlisted && items.length === 1 && page > 1) {
        setPage((currentPage) => Math.max(1, currentPage - 1));
      }
    } catch (error) {
      setActionNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  return (
    <PanelShell title="Wish List">
      <section className="space-y-4">
        {!isAuthenticated ? (
          <NoticeBanner tone="error" message="Please sign in to view your wishlist." />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.9rem] text-[#7e8795]">
                {wishlist?.totalResults === 1
                  ? '1 item saved'
                  : `${wishlist?.totalResults ?? 0} items saved`}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void wishlistQuery.refetch();
                }}
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
            </div>

            {actionNotice ? (
              <NoticeBanner tone={actionNotice.tone} message={actionNotice.message} />
            ) : null}

            {wishlistQuery.isLoading ? (
              <div className="flex min-h-[180px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
                <Loader2 size={18} className="mr-2 animate-spin" />
                Loading wishlist...
              </div>
            ) : wishlistQuery.error ? (
              <NoticeBanner tone="error" message={handleApiError(wishlistQuery.error).message} />
            ) : items.length > 0 ? (
              <>
                <div className="space-y-3">
                  {items.map((item) => {
                    const productPrice = toPriceNumber(item.product.price);
                    const isPending = pendingProductId === item.productId;

                    return (
                      <article
                        key={item.id}
                        className="flex flex-col gap-4 rounded-[12px] border border-[#e6edf4] bg-white p-4 md:flex-row md:items-center md:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-2">
                            <img
                              src={item.product.primaryImage?.url ?? FALLBACK_IMAGE}
                              alt={item.product.primaryImage?.altText ?? item.product.name}
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div className="min-w-0">
                            <Link
                              to={`/product/${item.product.slug}`}
                              className="line-clamp-2 text-[0.98rem] font-semibold text-[#303642] hover:text-[#1f5f9f]"
                            >
                              {item.product.name}
                            </Link>
                            <p className="mt-1 text-[0.84rem] text-[#7e8795]">
                              Added on {formatDate(item.createdAt)}
                            </p>
                            <p className="mt-2 text-[0.95rem] font-semibold text-[#24548b]">
                              {productPrice === null
                                ? 'Price on request'
                                : formatCurrency(productPrice, wishlist?.currency ?? 'INR')}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 md:justify-end">
                          <Button asChild variant="outline" size="sm">
                            <Link to={`/product/${item.product.slug}`}>View product</Link>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => {
                              void handleRemove(item.productId);
                            }}
                          >
                            {isPending ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                            Remove
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {(wishlist?.totalPages ?? 0) > 1 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1f7] pt-4">
                    <p className="text-[0.85rem] text-[#7e8795]">
                      Page {wishlist?.page ?? page} of {wishlist?.totalPages ?? 1}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={page >= (wishlist?.totalPages ?? 1)}
                        onClick={() => setPage((currentPage) => currentPage + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f5f9ff] text-[#24548b]">
                  <Heart size={20} />
                </div>
                <h3 className="mt-4 text-[1rem] font-semibold text-[#2f343d]">
                  Your wishlist is empty
                </h3>
                <p className="mt-1 text-[0.9rem] text-[#7e8795]">
                  Save products here so you can find them quickly later.
                </p>
                <Button asChild className="mt-4">
                  <Link to={SHOP_PATH}>Browse products</Link>
                </Button>
              </div>
            )}
          </>
        )}
      </section>
    </PanelShell>
  );
};

export default WishlistPanel;
