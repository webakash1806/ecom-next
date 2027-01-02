import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Eye, Heart, ShoppingCart, Star, StarHalf } from 'lucide-react';

import { isProductInStock, PRICE_ON_REQUEST } from '@/components/shop/shop-product.helpers';
import { buttonVariants } from '@/components/ui/button';
import { handleApiError } from '@/helpers/error.helpers';
import { useProductCardActions } from '@/hooks/useProductCardActions';
import { useToggleWishlistMutation, useWishlistProductState } from '@/hooks/useWishlist.hooks';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { getAuthPath } from '@/helpers/auth.helpers';

type ProductCardProps = {
  discountPercent?: number;
  imageUrl: string;
  imageSrcSet?: string | null;
  isAddingToCart?: boolean;
  isBuyingNow?: boolean;
  isOnSale?: boolean;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onCardClick?: () => void;
  price: string;
  productId?: number;
  productSlug?: string;
  productType?: string;
  regularPrice?: string;
  rating: number;
  reviewCount: number;
  stockStatus?: string;
  title: string;
};

const ProductCard = ({
  discountPercent = 0,
  imageUrl,
  imageSrcSet,
  isAddingToCart,
  isBuyingNow,
  isOnSale = false,
  onAddToCart,
  onBuyNow,
  onCardClick,
  price,
  productId,
  productSlug,
  productType,
  regularPrice,
  rating,
  reviewCount,
  stockStatus,
  title,
}: ProductCardProps) => {
  const MESSAGE_HIDE_DELAY_MS = 4000;
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const toggleWishlistMutation = useToggleWishlistMutation();
  const wishlistState = useWishlistProductState(productId, Boolean(user && productId));
  const [wishlistStatus, setWishlistStatus] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const wishlistStatusTimeoutRef = useRef<number | null>(null);
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.5;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
  const {
    cartActionError,
    cartActionSuccess,
    statusCountdown,
    handleAddToCartClick,
    handleBuyNowClick,
    handleCardClick,
    isInteractive,
    resolvedIsAddingToCart,
    resolvedIsBuyingNow,
  } = useProductCardActions({
    isAddingToCart,
    isBuyingNow,
    onAddToCart,
    onBuyNow,
    onCardClick,
    productId,
    productSlug,
  });
  const isWishlistPending =
    toggleWishlistMutation.isPending && toggleWishlistMutation.variables?.productId === productId;
  const isWishlisted = wishlistState.isWishlisted;
  const inStock = isProductInStock(stockStatus);
  const shouldShowSaleBadge = discountPercent > 0;
  const isVariableProduct = productType?.trim().toLowerCase() === 'variable';
  const productHref = productSlug ? `/product/${productSlug}` : null;
  const shouldUseNativeLink = Boolean(productHref) && typeof onCardClick !== 'function';

  const clearWishlistStatusTimer = () => {
    if (wishlistStatusTimeoutRef.current !== null) {
      window.clearTimeout(wishlistStatusTimeoutRef.current);
      wishlistStatusTimeoutRef.current = null;
    }
  };

  const showWishlistStatus = (tone: 'success' | 'error', message: string) => {
    clearWishlistStatusTimer();
    setWishlistStatus({ tone, message });
    wishlistStatusTimeoutRef.current = window.setTimeout(() => {
      setWishlistStatus(null);
      clearWishlistStatusTimer();
    }, MESSAGE_HIDE_DELAY_MS);
  };

  const handleWishlistClick = async () => {
    if (!productId) {
      return;
    }

    if (!user) {
      navigate(getAuthPath('login'));
      return;
    }

    try {
      const result = await toggleWishlistMutation.mutateAsync({ productId });
      showWishlistStatus(
        'success',
        result.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist'
      );
    } catch (error) {
      showWishlistStatus('error', handleApiError(error).message);
    }
  };

  const handleQuickViewClick = () => {
    if (!isInteractive) {
      return;
    }

    handleCardClick();
  };

  useEffect(() => {
    return () => {
      clearWishlistStatusTimer();
    };
  }, []);

  return (
    <article
      data-product-id={productId}
      role={shouldUseNativeLink ? undefined : isInteractive ? 'button' : undefined}
      tabIndex={shouldUseNativeLink ? undefined : isInteractive ? 0 : undefined}
      onClick={shouldUseNativeLink ? undefined : isInteractive ? handleCardClick : undefined}
      onKeyDown={
        shouldUseNativeLink
          ? undefined
          : isInteractive
            ? (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleCardClick();
                }
              }
            : undefined
      }
      className={`group @container relative flex h-full w-full flex-col rounded-[8px] border border-slate-300 bg-white p-1.5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-slate-400 hover:shadow-lg ${
        isInteractive ? 'cursor-pointer' : ''
      }`}
    >
      {shouldUseNativeLink ? (
        <Link to={productHref!} className="block" aria-label={`Open ${title}`}>
          <div className="relative overflow-hidden rounded-[8px] border border-slate-200 bg-white">
            <img
              sizes="auto, 240px"
              srcSet={imageSrcSet ?? undefined}
              src={imageUrl}
              alt={title}
              loading="lazy"
              className="h-48 w-full @max-[150px]:h-32 object-contain p-3 transition-transform duration-300 group-hover:scale-105"
            />
            {shouldShowSaleBadge ? (
              <div className="absolute top-2 left-2 z-10 rounded bg-rose-600 px-2 py-1 text-center text-[11px] leading-none font-bold text-white shadow-sm">
                <div>{discountPercent}% OFF</div>
              </div>
            ) : null}
          </div>
        </Link>
      ) : (
        <div className="relative overflow-hidden rounded-[8px] border border-slate-200 bg-white">
          <img
            sizes="auto, 240px"
            srcSet={imageSrcSet ?? undefined}
            src={imageUrl}
            alt={title}
            loading="lazy"
            className="h-48 w-full @max-[150px]:h-32 object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
          {shouldShowSaleBadge ? (
            <div className="absolute top-2 left-2 rounded bg-rose-600 px-2 py-1 text-center text-[11px] leading-none font-bold text-white shadow-sm">
              <div>{discountPercent}% OFF</div>
            </div>
          ) : null}
        </div>
      )}
      <div className="absolute top-3 right-3 z-20 flex translate-y-1.5 items-center gap-1.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
        <button
          type="button"
          data-open-product
          aria-label={`View ${title}`}
          disabled={!isInteractive}
          onClick={(event) => {
            event.stopPropagation();
            handleQuickViewClick();
          }}
          className="border-primary text-primary hover:bg-primary hover:text-primary-foreground inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border bg-white shadow-sm transition md:[@media(hover:none)]:hidden @max-[150px]:hidden"
        >
          <Eye size={13} />
        </button>
        <button
          type="button"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          disabled={isWishlistPending}
          onClick={(event) => {
            event.stopPropagation();
            void handleWishlistClick();
          }}
          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border bg-white shadow-sm transition ${
            isWishlisted
              ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
              : 'border-primary text-primary hover:bg-primary hover:text-primary-foreground'
          }`}
        >
          <Heart size={13} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col">
        {/* As tall as the sale badge, so titles line up on cards with nothing here. */}
        <div className="mb-1.5 flex min-h-[18px] items-center justify-between gap-2">
          {reviewCount > 0 ? (
            <div className="flex items-center gap-0.5 text-amber-500">
              {Array.from({ length: fullStars }).map((_, index) => (
                <Star key={`full-${index}`} size={12} fill="currentColor" />
              ))}
              {hasHalfStar && <StarHalf size={12} fill="currentColor" />}
              {Array.from({ length: emptyStars }).map((_, index) => (
                <Star key={`empty-${index}`} size={12} />
              ))}
              <span className="ml-1 text-xs font-medium text-slate-500">({reviewCount})</span>
            </div>
          ) : null}
          {isOnSale ? (
            <span className="shrink-0 rounded bg-rose-600 px-1.5 py-1 text-[10px] leading-none font-bold tracking-wide text-white uppercase shadow-sm">
              On sale
            </span>
          ) : null}
        </div>

        <h3 className="line-clamp-2 max-h-10 min-h-10 overflow-hidden text-xs leading-5 font-semibold text-slate-900">
          {shouldUseNativeLink ? <Link to={productHref!}>{title}</Link> : title}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <p data-price className="text-lg font-bold text-slate-900">
            {price}
          </p>
          {regularPrice ? (
            <p data-price className="text-xs font-semibold text-slate-500 line-through">
              {regularPrice}
            </p>
          ) : null}
        </div>

        {inStock && price === PRICE_ON_REQUEST ? (
          <Link
            to="/contact"
            onClick={(event) => event.stopPropagation()}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'text-primary mt-2.5 h-8 w-full text-xs'
            )}
          >
            Contact us for price
          </Link>
        ) : inStock ? (
          <div className="mt-2.5 flex items-center gap-2">
            {isVariableProduct ? (
              <button
                type="button"
                data-open-product
                disabled={!isInteractive}
                onClick={(event) => {
                  event.stopPropagation();
                  handleQuickViewClick();
                }}
                className={cn(buttonVariants({ size: 'sm' }), 'h-8 w-full text-xs')}
              >
                Choose Options
              </button>
            ) : (
              <>
                <button
                  type="button"
                  aria-label="Add to cart"
                  disabled={resolvedIsAddingToCart}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleAddToCartClick();
                  }}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'icon-sm' }),
                    'text-primary size-8'
                  )}
                >
                  <ShoppingCart size={14} />
                </button>
                <button
                  type="button"
                  disabled={resolvedIsBuyingNow}
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleBuyNowClick();
                  }}
                  className={cn(buttonVariants({ size: 'sm' }), 'h-8 flex-1 text-xs')}
                >
                  {resolvedIsBuyingNow ? 'Processing...' : 'Buy now'}
                </button>
              </>
            )}
          </div>
        ) : (
          <div
            className="cursor-disabled mt-2.5 inline-flex h-8 w-full items-center justify-center rounded-[8px] border border-red-300 bg-red-50 px-3 text-xs font-semibold text-red-700"
            aria-label="Out of stock"
          >
            Out of stock
          </div>
        )}

        {cartActionError ? (
          <p className="mt-2 line-clamp-2 text-[11px] font-medium text-red-600">
            {cartActionError}
            {statusCountdown ? ` (${statusCountdown}s)` : ''}
          </p>
        ) : cartActionSuccess ? (
          <p className="mt-2 line-clamp-2 text-[11px] font-medium text-emerald-600">
            {cartActionSuccess}
            {statusCountdown ? ` (${statusCountdown}s)` : ''}
          </p>
        ) : wishlistStatus ? (
          <p
            className={`mt-2 line-clamp-2 text-[11px] font-medium ${
              wishlistStatus.tone === 'success' ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {wishlistStatus.message}
          </p>
        ) : null}
      </div>
    </article>
  );
};

export default ProductCard;
