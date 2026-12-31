'use client';

import {
  type MouseEvent as ReactMouseEvent,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { FaFacebook, FaPinterest, FaWhatsapp, FaXTwitter } from 'react-icons/fa6';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  FacebookShareButton,
  PinterestShareButton,
  TwitterShareButton,
  WhatsappShareButton,
} from 'react-share';

import {
  BadgeCheck,
  Camera,
  ChevronRight,
  CircleX,
  CreditCard,
  Heart,
  House,
  Link2,
  Mail,
  Minus,
  Plus,
  Share,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { toast } from 'sonner';

import RichText from '@/components/RichText';
import type { ImagePreviewSliderProps } from '@/components/product/ImagePreviewSlider';
import {
  formatPriceLabel,
  getProductDisplayPrice,
  getProductImageUrl,
} from '@/components/shop/shop-product.helpers';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { getAuthPath } from '@/helpers/auth.helpers';
import {
  SHOP_PATH,
  getAttributePagePath,
  getBrandPath,
  getBrandProductsPath,
  getCategoryPath,
  getVariationLabel,
} from '@/helpers/catalog.helpers';
import { getApiErrorStatus, handleApiError } from '@/helpers/error.helpers';
import {
  isStockAvailable,
  pickVariation,
  withVariationLink,
} from '@/helpers/variation-link.helpers';
import { useAddCartItemMutation, useCartQuery } from '@/hooks/useCart.hooks';
import { useBrandsQuery, useProductBySlugQuery, useProductsQuery } from '@/hooks/useCatalog.hooks';
import {
  useCreateProductQuestionMutation,
  useProductQuestionsQuery,
} from '@/hooks/useProductQuestions.hooks';
import { useToggleWishlistMutation, useWishlistProductState } from '@/hooks/useWishlist.hooks';
import { useTrackProductView } from '@/lib/tracking';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import type {
  CatalogProductDetail,
  CatalogProductVariation,
  CategoryLink,
} from '@/types/catalog.types';
import type { ProductQuestionStatus } from '@/types/productQuestions.types';

/** The chosen picture alone: while the slider below loads, or when it can't. */
const PreviewPicture = ({ images, initialSlide, productName }: ImagePreviewSliderProps) => (
  <img src={images[initialSlide]?.url} alt={productName} className="h-full w-full object-contain" />
);

// The full-screen pictures bring a slider with them; loaded when they are opened.
const ImagePreviewSlider = lazy(() =>
  import('@/components/product/ImagePreviewSlider').catch(() => ({ default: PreviewPicture }))
);

const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';

const FALLBACK_PRODUCT_IMAGE = productPlaceholderImage;

type ProductTab = 'description' | 'additional-information' | 'qa';

type PriceSource = Pick<
  CatalogProductDetail | CatalogProductVariation,
  'onSale' | 'price' | 'regularPrice' | 'salePrice'
>;

const toNumber = (value: string | null): number | null => {
  if (value === null) {
    return null;
  }

  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getDiscountPercent = (
  regularPrice: string | null,
  salePrice: string | null
): number | null => {
  const regular = toNumber(regularPrice);
  const sale = toNumber(salePrice);

  if (!regular || !sale || regular <= sale) {
    return null;
  }

  return Math.round(((regular - sale) / regular) * 100);
};

const normalizeStockStatus = (status: string): string => status.trim().toLowerCase();

const getStockStatusLabel = (status: string, stockQuantity: number | null): string => {
  const normalizedStatus = normalizeStockStatus(status);

  if (normalizedStatus === 'instock') {
    return stockQuantity && stockQuantity > 0 ? `${stockQuantity} available` : 'In stock';
  }

  if (normalizedStatus === 'onbackorder') {
    return 'Available on backorder';
  }

  return 'Out of stock';
};

const getVariationImageUrl = (variation: CatalogProductVariation): string | null => {
  if (variation.imageUrl) {
    return variation.imageUrl;
  }

  const primaryImage = variation.images.find((image) => image.isPrimary) ?? variation.images[0];
  return primaryImage?.url ?? null;
};

const getVariationImageUrls = (variation: CatalogProductVariation): string[] => {
  const urlsFromImages = (variation.images ?? [])
    .map((image) => image.url?.trim() ?? '')
    .filter((url) => url.length > 0);

  if (urlsFromImages.length > 0) {
    return urlsFromImages;
  }

  const fallback = variation.imageUrl?.trim() ?? '';
  return fallback ? [fallback] : [];
};

const getLegacyProductBrand = (product: CatalogProductDetail): string | null => {
  const brandAttribute = product.attributes.find(
    (attribute) => attribute.value && attribute.name.trim().toLowerCase().includes('brand')
  );

  if (brandAttribute?.value) {
    return brandAttribute.value;
  }

  return null;
};

const normalizeQuantityInput = (value: string): number => {
  const trimmed = value.trim();
  const parsed = Number(trimmed);
  if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) {
    return 1;
  }

  return Math.max(1, Math.floor(parsed));
};

const RatingStars = ({ rating }: { rating: number }) => {
  return (
    <div className="flex items-center gap-1 text-amber-500">
      {Array.from({ length: 5 }).map((_, index) => {
        const starNumber = index + 1;
        const filled = rating >= starNumber;

        return (
          <Star
            key={`rating-star-${starNumber}`}
            size={18}
            fill={filled ? 'currentColor' : 'none'}
          />
        );
      })}
    </div>
  );
};

const formatQuestionDate = (value: string): string =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const getQuestionStatusClassName = (status: ProductQuestionStatus): string => {
  switch (status) {
    case 'approved':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'rejected':
      return 'border-red-200 bg-red-50 text-red-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
};

const toQuestionStatusLabel = (status: ProductQuestionStatus): string =>
  status.charAt(0).toUpperCase() + status.slice(1);

interface ProductDetailProps {
  /** Sent with the page, in rupees and up to a few minutes old. Shown until the browser has its own copy. */
  serverProduct?: CatalogProductDetail;
  /** The categories above it, top one first. */
  trail?: CategoryLink[];
}

const ProductDetail = ({ serverProduct, trail = [] }: ProductDetailProps) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { search } = useLocation();
  const user = useAppSelector(selectUser);
  const { data: freshProduct, error, isError, isLoading } = useProductBySlugQuery(slug);
  const product = freshProduct ?? serverProduct;
  const hasServerPrices = !freshProduct && !isError;
  const priceLabel = (value: string | null) => (
    <span data-price>{formatPriceLabel(value, product?.currency)}</span>
  );
  const cartQuery = useCartQuery(Boolean(user));
  const { data: brandsData } = useBrandsQuery(Boolean(product?.brandId));
  const addCartItemMutation = useAddCartItemMutation();
  const createQuestionMutation = useCreateProductQuestionMutation();
  const toggleWishlistMutation = useToggleWishlistMutation();
  const wishlistState = useWishlistProductState(product?.id, Boolean(user && product?.id));

  const [activeTab, setActiveTab] = useState<ProductTab>('description');
  const [quantityInput, setQuantityInput] = useState('1');
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [selectedVariationId, setSelectedVariationId] = useState<number | null>(null);
  const [cartActionError, setCartActionError] = useState<string | null>(null);
  const [cartActionSuccess, setCartActionSuccess] = useState<string | null>(null);
  const [wishlistActionNotice, setWishlistActionNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [shareActionMessage, setShareActionMessage] = useState<string | null>(null);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [previewImageIndex, setPreviewImageIndex] = useState(0);
  const [questionDraft, setQuestionDraft] = useState('');
  const [qaFeedback, setQaFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  // null until the page runs: phones show the bar at once, larger screens wait.
  const [isBuyBarVisible, setIsBuyBarVisible] = useState<boolean | null>(null);
  const watchBuyButtons = useCallback((node: HTMLDivElement) => {
    // The header covers the top of the page, so buttons behind it are out of sight.
    const headerHeight = document.querySelector('header')?.offsetHeight ?? 0;
    const observer = new IntersectionObserver(
      // A fast scroll reports several positions at once; the last one is now.
      (entries) => setIsBuyBarVisible(!entries[entries.length - 1].isIntersecting),
      { rootMargin: `-${headerHeight}px 0px 0px` }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const imageFrameRef = useRef<HTMLDivElement | null>(null);
  const shareMenuRef = useRef<HTMLDivElement | null>(null);
  const productQuestionsQuery = useProductQuestionsQuery(
    slug,
    {},
    Boolean(activeTab === 'qa' && slug)
  );

  const images = useMemo(() => {
    if (!product) {
      return [];
    }

    const galleryImages: Array<{
      id: number;
      url: string;
      srcSet?: string | null;
      altText: string | null;
    }> = [];
    const seenUrls = new Set<string>();
    const srcSetByUrl = new Map(
      [...product.images, ...product.variations.flatMap((variation) => variation.images)].map(
        (image) => [image.url, image.srcSet]
      )
    );

    const pushUniqueImage = (id: number, url: string | null, altText: string | null) => {
      const trimmedUrl = (url ?? '').trim();
      if (trimmedUrl.length === 0 || seenUrls.has(trimmedUrl)) {
        return;
      }

      seenUrls.add(trimmedUrl);
      galleryImages.push({
        id,
        url: trimmedUrl,
        srcSet: srcSetByUrl.get(trimmedUrl),
        altText,
      });
    };

    const productImages =
      product.images.length > 0
        ? product.images
        : [
            {
              id: product.id,
              url: FALLBACK_PRODUCT_IMAGE,
              altText: product.name,
              isPrimary: true,
              sortOrder: 0,
            },
          ];

    const primaryImage = productImages.find((image) => image.isPrimary) ?? productImages[0];
    pushUniqueImage(primaryImage.id, primaryImage.url, primaryImage.altText ?? product.name);

    productImages.forEach((image) => {
      if (image.id !== primaryImage.id) {
        pushUniqueImage(image.id, image.url, image.altText ?? product.name);
      }
    });

    let syntheticImageId = -1;
    product.variations.forEach((variation) => {
      const variationImageUrls = getVariationImageUrls(variation);
      variationImageUrls.forEach((variationImageUrl) => {
        pushUniqueImage(syntheticImageId, variationImageUrl, product.name);
        syntheticImageId -= 1;
      });
    });

    if (galleryImages.length === 0) {
      galleryImages.push({
        id: product.id,
        url: FALLBACK_PRODUCT_IMAGE,
        altText: product.name,
      });
    }

    return galleryImages;
  }, [product]);

  const selectedVariation = useMemo(() => {
    const variations = product?.variations ?? [];

    return (
      variations.find((variation) => variation.id === selectedVariationId) ??
      pickVariation(variations, search)
    );
  }, [product, search, selectedVariationId]);
  useTrackProductView(freshProduct, selectedVariation);

  const selectedImage = (() => {
    if (images.length === 0) {
      return null;
    }

    if (selectedImageId !== null) {
      const explicitSelection = images.find((image) => image.id === selectedImageId);

      if (explicitSelection) {
        return explicitSelection;
      }
    }

    if (selectedVariation) {
      const selectedVariationImageUrl = getVariationImageUrl(selectedVariation);
      if (selectedVariationImageUrl) {
        return images.find((image) => image.url === selectedVariationImageUrl) ?? images[0];
      }
    }

    return images[0];
  })();

  const hasVariations = Boolean(product && product.variations.length > 0);
  // An option without its own price sells at the product's price, so show that one.
  const activePriceSource: PriceSource | null =
    (selectedVariation?.price ?? selectedVariation?.regularPrice)
      ? selectedVariation
      : (product ?? null);
  const regularPrice = activePriceSource
    ? (activePriceSource.regularPrice ?? activePriceSource.price ?? null)
    : null;
  const displayPrice = activePriceSource?.price ?? activePriceSource?.regularPrice ?? null;
  const salePrice = activePriceSource?.onSale ? (activePriceSource.salePrice ?? null) : null;
  const isOnSaleLabelVisible = Boolean(activePriceSource?.onSale);
  const finalPriceForDiscount = isOnSaleLabelVisible ? salePrice : displayPrice;
  const finalPrice = finalPriceForDiscount ?? displayPrice;
  const hasPrice = Number(finalPrice) > 0;
  const discountPercent =
    regularPrice && finalPriceForDiscount
      ? getDiscountPercent(regularPrice, finalPriceForDiscount)
      : null;

  const inStock = product
    ? selectedVariation
      ? isStockAvailable(
          normalizeStockStatus(selectedVariation.stockStatus),
          selectedVariation.stockQuantity
        )
      : product.variations.length > 0
        ? product.variations.some((variation) =>
            isStockAvailable(normalizeStockStatus(variation.stockStatus), variation.stockQuantity)
          )
        : isStockAvailable(normalizeStockStatus(product.stockStatus), product.stockQuantity)
    : false;

  const rating = product
    ? Math.max(0, Math.min(5, Number.parseFloat(product.averageRating) || 0))
    : 0;
  const ratingCount = product?.ratingCount ?? 0;
  const orderCount = product?.orderCount ?? 0;
  const resolvedBrand =
    product?.brandId != null
      ? (brandsData?.results.find((brand) => brand.id === product.brandId) ?? null)
      : null;
  const legacyBrandName = product ? getLegacyProductBrand(product) : null;
  const productBrand = resolvedBrand?.name ?? legacyBrandName ?? 'N/A';
  // The brand sent with the product is used until the list of shown brands is in.
  const brandSlug = brandsData ? resolvedBrand?.slug : product?.brand?.slug;
  const brandRoute = brandSlug
    ? getBrandPath(brandSlug)
    : legacyBrandName
      ? getBrandProductsPath(legacyBrandName)
      : null;
  const selectedVariationLabel = selectedVariation ? getVariationLabel(selectedVariation) : null;
  const stockStatusLabel = selectedVariation
    ? getStockStatusLabel(selectedVariation.stockStatus, selectedVariation.stockQuantity)
    : getStockStatusLabel(product?.stockStatus ?? 'outofstock', product?.stockQuantity ?? null);
  const quantityStockSource = selectedVariation
    ? {
        status: normalizeStockStatus(selectedVariation.stockStatus),
        quantity: selectedVariation.stockQuantity,
      }
    : {
        status: normalizeStockStatus(product?.stockStatus ?? ''),
        quantity: product?.stockQuantity ?? null,
      };
  const maxAllowedQuantity =
    quantityStockSource.status === 'instock' &&
    quantityStockSource.quantity !== null &&
    quantityStockSource.quantity > 0
      ? Math.min(100, quantityStockSource.quantity)
      : 100;

  const availableStockForLimit = maxAllowedQuantity;

  const existingCartQuantity = useMemo(() => {
    if (!product || !cartQuery.data) {
      return 0;
    }

    const matchedItem = cartQuery.data.items.find((item) => {
      if (item.productId !== product.id) {
        return false;
      }

      if (selectedVariation) {
        return item.variationId === selectedVariation.id;
      }

      return item.variationId === null;
    });

    return matchedItem?.quantity ?? 0;
  }, [cartQuery.data, product, selectedVariation]);

  const maxAddable = Math.max(0, availableStockForLimit - existingCartQuantity);

  const typedQuantityNumber = Number(quantityInput.trim());
  const isQuantityOverAvailableStock = Boolean(
    Number.isFinite(typedQuantityNumber) && typedQuantityNumber > maxAddable
  );

  const quantityStockLimitMessage = isQuantityOverAvailableStock
    ? maxAddable === 0
      ? 'Out of stock'
      : existingCartQuantity > 0
        ? `You have ${existingCartQuantity} in cart. Only ${maxAddable} more can be added.`
        : `Only ${availableStockForLimit} available in stock`
    : null;

  const isIncrementDisabled = Boolean(normalizeQuantityInput(quantityInput) >= 100);
  const skuLabel = selectedVariation?.sku ?? product?.sku ?? '';

  const primaryCategory = product?.categories[0];

  const relatedProductsQuery = useProductsQuery(
    { page: 1, limit: 8, categoryId: primaryCategory?.id },
    Boolean(primaryCategory?.id)
  );

  const relatedProducts = useMemo(() => {
    if (!product) {
      return [];
    }

    return (relatedProductsQuery.data?.results ?? [])
      .filter((relatedProduct) => relatedProduct.id !== product.id)
      .slice(0, 5);
  }, [product, relatedProductsQuery.data?.results]);

  const dimensionsLabel = product
    ? [product.dimensions.length, product.dimensions.width, product.dimensions.height]
        .filter((value): value is string => Boolean(value))
        .join(' x ')
    : '';
  const warrantyLabel =
    selectedVariation?.warranty?.trim() ||
    product?.warranty?.trim() ||
    'Warranty as per company policy';
  const weightLabel = product?.weight ? `${product.weight} ${product.weightUnit ?? 'g'}` : '';
  const dimensionsLabelWithUnit = dimensionsLabel
    ? `${dimensionsLabel} ${product?.dimensionUnit ?? 'cm'}`
    : '';

  const visibleAttributes = useMemo(
    () => (product?.attributes ?? []).filter((attribute) => attribute.isVisible && attribute.value),
    [product]
  );
  const isWishlistPending =
    toggleWishlistMutation.isPending && toggleWishlistMutation.variables?.productId === product?.id;
  const isWishlisted = wishlistState.isWishlisted;
  const publicQuestions = productQuestionsQuery.data?.results ?? [];
  const productQuestionsError = productQuestionsQuery.error
    ? handleApiError(productQuestionsQuery.error).message
    : null;

  const addToCart = async (redirectToCart: boolean) => {
    if (!product) {
      return;
    }

    if (!inStock) {
      setCartActionError('This product is currently out of stock.');
      return;
    }

    if (!user) {
      navigate(getAuthPath('login'));
      return;
    }

    setCartActionError(null);
    setCartActionSuccess(null);

    if (product.variations.length > 0 && !selectedVariation) {
      setCartActionError('Please select an option before adding this item to the cart.');
      return;
    }

    if (quantityError || quantityStockLimitMessage) {
      setCartActionError(quantityError || quantityStockLimitMessage);
      if (isBuyBarVisible) toast.error(quantityError || quantityStockLimitMessage);
      return;
    }

    try {
      await addCartItemMutation.mutateAsync({
        productId: product.id,
        variationId: selectedVariation?.id,
        quantity: normalizeQuantityInput(quantityInput),
      });

      if (redirectToCart) {
        navigate('/cart');
        return;
      }

      setCartActionSuccess('Added to cart successfully.');
      if (isBuyBarVisible) toast.success('Added to cart successfully.');
    } catch (error) {
      setCartActionError(handleApiError(error).message);
      if (isBuyBarVisible) toast.error(handleApiError(error).message);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) {
      return;
    }

    if (!user) {
      navigate(getAuthPath('login'));
      return;
    }

    setWishlistActionNotice(null);

    try {
      const result = await toggleWishlistMutation.mutateAsync({
        productId: product.id,
      });
      setWishlistActionNotice({
        tone: 'success',
        message: result.wishlisted ? 'Added to wishlist.' : 'Removed from wishlist.',
      });
    } catch (error) {
      setWishlistActionNotice({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  const handleCreateQuestion = async () => {
    if (!product || !slug) {
      return;
    }

    if (!user) {
      navigate(getAuthPath('login'));
      return;
    }

    if (!questionDraft.trim()) {
      setQaFeedback({
        tone: 'error',
        message: 'Enter your question before submitting.',
      });
      return;
    }

    setQaFeedback(null);

    try {
      await createQuestionMutation.mutateAsync({
        productIdOrSlug: slug,
        content: questionDraft.trim(),
      });
      setQuestionDraft('');
      setQaFeedback({
        tone: 'success',
        message: 'Your question was submitted and is pending admin review.',
      });
    } catch (error) {
      setQaFeedback({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareImageUrl = selectedImage?.url ?? images[0]?.url ?? FALLBACK_PRODUCT_IMAGE;
  const shareProductName = product?.name ?? 'Product';
  const gmailShareHref = `https://mail.google.com/mail/u/0/?view=cm&fs=1&tf=1&su=${encodeURIComponent(
    shareProductName
  )}&body=${encodeURIComponent(`${shareProductName}\r\n\r\n${shareUrl}`)}`;
  const emailShareHref = `mailto:?subject=${encodeURIComponent(shareProductName)}&body=${encodeURIComponent(
    `${shareProductName}\r\n\r\n${shareUrl}`
  )}`;
  const handleEmailShareClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setShareActionMessage(null);

    try {
      const shareWindow = window.open(gmailShareHref, '_blank', 'noopener,noreferrer');
      if (!shareWindow) {
        window.location.assign(emailShareHref);
      }
    } catch {
      try {
        window.location.assign(emailShareHref);
      } catch {
        window.open(emailShareHref, '_self');
      }
    }

    window.setTimeout(() => {
      setIsShareMenuOpen(false);
    }, 0);
  };

  const openImagePreview = () => {
    const selectedIndex = images.findIndex((image) => image.id === selectedImage?.id);
    setPreviewImageIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setIsImagePreviewOpen(true);
  };

  const copyProductLink = async () => {
    if (!shareUrl) return;
    setShareActionMessage(null);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareActionMessage('Product link copied to clipboard.');
      setIsShareMenuOpen(false);
    } catch {
      setShareActionMessage('Unable to copy. Please copy the URL manually.');
    }
  };

  useEffect(() => {
    if (!isShareMenuOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (!shareMenuRef.current) return;
      if (!shareMenuRef.current.contains(event.target as Node)) {
        setIsShareMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isShareMenuOpen]);

  if (!slug) {
    return (
      <section className="bg-background px-4 py-6 md:px-8">
        <div className="max-w-8xl mx-auto rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
          Invalid product link.
        </div>
      </section>
    );
  }

  if (isLoading && !product) {
    return (
      <section className="bg-background px-4 py-6 md:px-8">
        <div className="max-w-8xl mx-auto rounded-md border border-input bg-white p-4 md:p-6">
          <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,0.8fr)]">
            <div className="h-[560px] animate-pulse rounded-md bg-muted" />
            <div className="h-[560px] animate-pulse rounded-md bg-muted" />
            <div className="h-[560px] animate-pulse rounded-md bg-muted md:max-xl:hidden" />
          </div>
        </div>
      </section>
    );
  }

  if (!product || getApiErrorStatus(error) === 404) {
    return (
      <section className="bg-background px-4 py-6 md:px-8">
        <div className="max-w-8xl mx-auto rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
          We could not load this product right now.
        </div>
      </section>
    );
  }

  return (
    <section
      className={`bg-background p-2 sm:p-3 md:p-4 [&_button]:cursor-pointer ${hasServerPrices ? 'server-prices' : ''}`}
    >
      <div className="max-w-8xl mx-auto">
        {/* One line always: a long path slides sideways on phones. */}
        <nav
          aria-label="breadcrumb"
          className="mb-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ol className="mx-auto flex w-max items-center gap-0.5 text-xs text-muted-foreground">
            <li>
              <Link to="/" aria-label="Home" className="hover:text-primary">
                <House size={14} />
              </Link>
            </li>
            <li aria-hidden>
              <ChevronRight size={12} />
            </li>
            <li>
              <Link to={SHOP_PATH} className="hover:text-primary">
                Products
              </Link>
            </li>
            {trail.map((category) => (
              <li key={category.id} className="contents">
                <span aria-hidden>
                  <ChevronRight size={12} />
                </span>
                <Link to={getCategoryPath(category.slug)} className="hover:text-primary">
                  {category.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,3.5fr)_minmax(0,5.5fr)_minmax(0,3fr)] xl:items-start">
          <div className="h-full min-w-0 xl:self-stretch">
            <article className="min-w-0 rounded-md border border-input bg-white p-2 md:p-4 md:sticky md:top-28 md:z-10 lg:top-40">
              <div ref={imageFrameRef} className="relative aspect-square w-full">
                {isOnSaleLabelVisible ? (
                  <span className="absolute top-1 left-1 z-10 rounded-md border border-rose-600 bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white shadow-sm">
                    Sale
                  </span>
                ) : null}
                <div ref={shareMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsShareMenuOpen((previous) => !previous);
                    }}
                    aria-label="Share product"
                    aria-expanded={isShareMenuOpen}
                    className="absolute top-0 right-1 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-foreground hover:text-primary"
                  >
                    <Share size={20} strokeWidth={2.5} />
                  </button>
                  {isShareMenuOpen ? (
                    <div className="absolute top-8 right-2 z-20 w-[160px] rounded-md border border-input bg-popover py-2 shadow-[0_4px_12px_rgba(0,0,0,0.08)]">
                      {/* Upward pointing arrow */}
                      <div className="absolute -top-[5px] right-[7px] h-2.5 w-2.5 rotate-45 border-t border-l border-input bg-popover" />

                      <div className="relative z-10 flex flex-col justify-between gap-2 px-3 py-1.5 text-sm font-medium text-foreground">
                        <button
                          type="button"
                          className="flex items-center gap-3 text-sm font-medium text-foreground"
                          onClick={handleEmailShareClick}
                        >
                          <Mail size={16} />
                          <span>Email</span>
                        </button>

                        <PinterestShareButton
                          url={shareUrl}
                          media={shareImageUrl}
                          description={product.name}
                          className="relative z-10 flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                          onShareWindowClose={() => setIsShareMenuOpen(false)}
                        >
                          <FaPinterest size={16} className="text-[#bd081c]" />
                          <span>Pinterest</span>
                        </PinterestShareButton>

                        <FacebookShareButton
                          url={shareUrl}
                          hashtag="#product"
                          className="relative z-10 flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                          onShareWindowClose={() => setIsShareMenuOpen(false)}
                        >
                          <FaFacebook size={16} className="text-[#1877f2]" />
                          <span>Facebook</span>
                        </FacebookShareButton>

                        <TwitterShareButton
                          url={shareUrl}
                          title={product.name}
                          className="relative z-10 flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                          onShareWindowClose={() => setIsShareMenuOpen(false)}
                        >
                          <div className="flex h-[16px] w-[16px] items-center justify-center rounded-full bg-[#111] text-white">
                            <FaXTwitter size={10} />
                          </div>
                          <span>X</span>
                        </TwitterShareButton>
                        <WhatsappShareButton
                          url={shareUrl}
                          title={product.name}
                          className="relative z-10 flex w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-medium text-foreground hover:bg-muted"
                          onShareWindowClose={() => setIsShareMenuOpen(false)}
                        >
                          <FaWhatsapp size={16} className="text-[#25D366]" />
                          <span>WhatsApp</span>
                        </WhatsappShareButton>

                        <button
                          type="button"
                          onClick={() => {
                            void copyProductLink();
                          }}
                          className="relative z-10 text-sm flex w-full items-center gap-3 text-left text-foreground hover:bg-muted"
                        >
                          <Link2 size={16} />
                          <span>Copy Link</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={openImagePreview}
                  aria-label="Open image preview"
                  className="absolute top-11 right-1 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white"
                >
                  <Camera size={18} />
                </button>
                <img
                  sizes="(min-width: 1280px) 480px, (min-width: 768px) 50vw, 100vw"
                  srcSet={selectedImage?.srcSet ?? undefined}
                  src={selectedImage?.url ?? FALLBACK_PRODUCT_IMAGE}
                  alt={selectedImage?.altText ?? product.name}
                  onClick={openImagePreview}
                  className="h-full w-full cursor-zoom-in object-contain"
                />
              </div>
              <div className="mt-2 grid grid-cols-6 gap-2">
                {images.slice(0, 6).map((image, index) => {
                  const isSelected = image.id === selectedImage?.id;

                  return (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => setSelectedImageId(image.id)}
                      className={`rounded border p-1 ${
                        isSelected ? 'border-primary' : 'border-input hover:border-muted-foreground'
                      }`}
                    >
                      <img
                        sizes="80px"
                        srcSet={image.srcSet ?? undefined}
                        src={image.url}
                        alt={image.altText ?? `${product.name} ${index + 1}`}
                        className="h-12 w-full object-contain"
                      />
                    </button>
                  );
                })}
              </div>
              {shareActionMessage ? (
                <p className="mt-3 text-xs font-medium text-primary">{shareActionMessage}</p>
              ) : null}
            </article>
          </div>

          <article className="min-w-0 rounded-md border border-input bg-white p-4 md:self-start">
            <h1 className="text-xl leading-[1.2] font-semibold text-foreground md:text-2xl">
              {product.name}
            </h1>

            {ratingCount > 0 || orderCount > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                {ratingCount > 0 ? (
                  <>
                    <RatingStars rating={rating} />
                    <span className="text-muted-foreground">({ratingCount})</span>
                    <span>
                      {ratingCount} {ratingCount === 1 ? 'Review' : 'Reviews'}
                    </span>
                  </>
                ) : null}
                {ratingCount > 0 && orderCount > 0 ? (
                  <span className="text-muted-foreground/50">|</span>
                ) : null}
                {orderCount > 0 ? (
                  <span>
                    {orderCount.toLocaleString('en-IN')} {orderCount === 1 ? 'Order' : 'Orders'}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="mt-6 space-y-2">
              {/* null means no saving, so no old price is crossed out. */}
              {hasPrice && discountPercent !== null ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <p className="min-w-28 text-foreground">MRP:</p>
                  <p className="font-semibold text-foreground line-through">
                    {priceLabel(regularPrice)}
                  </p>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:text-base">
                <p className="min-w-28 font-semibold text-foreground">
                  {hasPrice && discountPercent !== null ? 'Sale Price:' : 'Price:'}
                </p>
                <p className="text-base leading-none font-bold text-primary md:text-2xl">
                  {priceLabel(hasPrice ? finalPrice : null)}
                </p>
                {hasPrice && discountPercent ? (
                  <p className="rounded bg-rose-600 px-2 py-1 text-xs leading-none font-bold text-white shadow-sm">
                    {discountPercent}% OFF
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-md border border-input bg-primary/5 px-3 py-2 text-sm text-foreground">
              <BadgeCheck size={18} className="text-muted-foreground" />
              <span>{warrantyLabel}</span>
            </div>

            {hasVariations ? (
              <div className="mt-6 space-y-2">
                <div className="flex flex-wrap items-center gap-1">
                  <p className="text-base font-normal text-foreground">Choose option :</p>
                  {selectedVariationLabel ? (
                    <span className="text-base font-semibold text-foreground">
                      {selectedVariationLabel}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variations.map((variation) => {
                    const isSelected = variation.id === selectedVariation?.id;
                    const variationInStock = isStockAvailable(
                      normalizeStockStatus(variation.stockStatus),
                      variation.stockQuantity
                    );
                    const variationRegularPrice = variation.regularPrice ?? variation.price ?? null;
                    const variationPrice = variation.price ?? variation.regularPrice ?? null;
                    const variationSalePrice = variation.onSale
                      ? (variation.salePrice ?? null)
                      : null;
                    const variationDiscountPercent =
                      variationRegularPrice && variationSalePrice
                        ? getDiscountPercent(variationRegularPrice, variationSalePrice)
                        : variationRegularPrice && variationPrice
                          ? getDiscountPercent(variationRegularPrice, variationPrice)
                          : null;

                    return (
                      <button
                        key={variation.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariationId(variation.id);
                          // replaceState, not navigate: no reload and no extra Back step.
                          window.history.replaceState(
                            null,
                            '',
                            `${window.location.pathname}${withVariationLink(search, variation.linkQuery)}`
                          );
                          setSelectedImageId(null);
                          setQuantityInput('1');
                          setQuantityError(null);
                        }}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          isSelected
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'border-input bg-white hover:border-muted-foreground'
                        }`}
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {getVariationLabel(variation)}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-primary">
                            {priceLabel(
                              (variation.onSale
                                ? (variationSalePrice ?? variationPrice)
                                : variationPrice) ?? product.price
                            )}
                          </p>
                          {variationDiscountPercent !== null ? (
                            <p className="text-xs font-semibold text-muted-foreground line-through">
                              {priceLabel(variationRegularPrice)}
                            </p>
                          ) : null}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <p
                            className={`text-xs font-medium ${
                              variationInStock ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {getStockStatusLabel(variation.stockStatus, variation.stockQuantity)}
                          </p>
                          {variationDiscountPercent ? (
                            <p className="rounded bg-rose-600 px-1.5 py-0.5 text-xs leading-none font-bold text-white shadow-sm">
                              {variationDiscountPercent}% OFF
                            </p>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-medium">
              <span
                className={`inline-flex rounded-full border px-3 py-1 ${
                  inStock
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {stockStatusLabel}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <p className="text-base font-semibold text-foreground">Quantity :</p>
              <div className="inline-flex h-10 items-center overflow-hidden rounded-[8px] border border-black/[0.145] bg-white">
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.max(1, normalizeQuantityInput(quantityInput) - 1);
                    setQuantityInput(String(next));
                    if (next <= maxAddable) {
                      setQuantityError(null);
                    }
                  }}
                  className="inline-flex h-full w-10 items-center justify-center text-primary"
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={quantityInput}
                  onChange={(event) => {
                    const val = event.target.value;
                    setQuantityInput(val);
                    const parsed = Number(val.trim());
                    if (Number.isFinite(parsed) && parsed > maxAddable) {
                      if (maxAddable === 0) {
                        setQuantityError('Out of stock');
                      } else {
                        setQuantityError(
                          existingCartQuantity > 0
                            ? `You have ${existingCartQuantity} in cart. Only ${maxAddable} more can be added.`
                            : `Only ${availableStockForLimit} available in stock`
                        );
                      }
                    } else {
                      setQuantityError(null);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'e' ||
                      event.key === 'E' ||
                      event.key === '+' ||
                      event.key === '-'
                    ) {
                      event.preventDefault();
                    }
                  }}
                  onBlur={() => {
                    const normalized = normalizeQuantityInput(quantityInput);
                    const capped = Math.min(normalized, availableStockForLimit);
                    setQuantityInput(String(capped));
                    setQuantityError(null);
                  }}
                  onPaste={(event) => {
                    const pastedText = event.clipboardData.getData('text');
                    if (/[^0-9]/.test(pastedText)) {
                      event.preventDefault();
                    }
                  }}
                  onBeforeInput={(event) => {
                    if (event.data && /[^0-9]/.test(event.data)) {
                      event.preventDefault();
                    }
                  }}
                  className="h-full w-14 [appearance:textfield] border-x border-black/[0.145] px-2 text-center text-base font-semibold text-foreground outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  aria-label="Quantity"
                />
                <button
                  type="button"
                  disabled={isIncrementDisabled}
                  onClick={() => {
                    const next = normalizeQuantityInput(quantityInput) + 1;
                    if (next > maxAddable) {
                      if (maxAddable === 0) {
                        setQuantityError('Out of stock');
                      } else {
                        setQuantityError(
                          existingCartQuantity > 0
                            ? `You have ${existingCartQuantity} in cart. Only ${maxAddable} more can be added.`
                            : `Only ${availableStockForLimit} available in stock`
                        );
                      }
                    } else {
                      setQuantityInput(String(next));
                      setQuantityError(null);
                    }
                  }}
                  className="inline-flex h-full w-10 items-center justify-center text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>
              {quantityError || quantityStockLimitMessage ? (
                <p className="text-sm font-medium text-red-600">
                  {quantityError || quantityStockLimitMessage}
                </p>
              ) : null}
            </div>

            <div ref={watchBuyButtons} className="mt-4 flex flex-wrap items-center gap-2">
              {inStock && !hasPrice ? (
                <Button asChild size="lg">
                  <Link to="/contact">Contact us for price</Link>
                </Button>
              ) : inStock ? (
                <>
                  <Button
                    type="button"
                    disabled={addCartItemMutation.isPending || maxAddable === 0}
                    onClick={() => {
                      void addToCart(true);
                    }}
                    size="lg"
                    className="max-sm:flex-1 max-sm:px-3"
                  >
                    {addCartItemMutation.isPending ? 'Processing...' : 'Buy now'}
                  </Button>
                  <Button
                    type="button"
                    disabled={addCartItemMutation.isPending || maxAddable === 0}
                    onClick={() => {
                      void addToCart(false);
                    }}
                    size="lg"
                    className="max-sm:flex-1 max-sm:px-3"
                  >
                    <ShoppingCart size={18} />
                    {addCartItemMutation.isPending ? 'Adding...' : 'Add to cart'}
                  </Button>
                </>
              ) : (
                <div className="inline-flex h-11 min-w-[200px] items-center justify-center rounded-md border border-red-200 bg-red-50 px-5 text-sm font-semibold text-red-700">
                  Out of stock
                </div>
              )}
              <Button
                type="button"
                disabled={isWishlistPending}
                onClick={() => {
                  void handleToggleWishlist();
                }}
                variant="outline"
                size="lg"
                className={`max-sm:w-12 max-sm:px-0 ${isWishlisted ? 'text-rose-600' : ''}`}
              >
                <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                <span className="max-sm:sr-only">
                  {isWishlistPending ? 'Saving...' : isWishlisted ? 'Saved' : 'Save'}
                </span>
              </Button>
            </div>

            {cartActionSuccess ? (
              <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {cartActionSuccess}
              </p>
            ) : null}
            {cartActionError ? (
              <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {cartActionError}
              </p>
            ) : null}
            {wishlistActionNotice ? (
              <p
                className={`mt-4 rounded-md border px-3 py-2 text-sm ${
                  wishlistActionNotice.tone === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {wishlistActionNotice.message}
              </p>
            ) : null}

            <dl className="mt-6 space-y-2 text-sm leading-tight text-foreground">
              <div>
                <dt className="inline font-semibold">Categories:</dt>
                <dd className="inline pl-2">
                  {product.categories.length > 0 ? (
                    product.categories.map((category, index) => (
                      <span key={category.id}>
                        {index > 0 ? ', ' : null}
                        <Link
                          to={getCategoryPath(category.slug)}
                          className="text-primary hover:underline"
                        >
                          {category.name}
                        </Link>
                      </span>
                    ))
                  ) : (
                    <span>Uncategorized</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold">Product Sku:</dt>
                <dd className="inline pl-2">{skuLabel}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Product Brand:</dt>
                <dd className="inline pl-2">
                  {brandRoute === null ? (
                    <span>N/A</span>
                  ) : (
                    <Link to={brandRoute} className="text-primary hover:underline">
                      {productBrand}
                    </Link>
                  )}
                </dd>
              </div>
            </dl>
          </article>

          <aside className="min-w-0 space-y-4 md:max-xl:col-span-2 xl:row-span-2 xl:self-start">
            <div className="rounded-md border border-input bg-white">
              {[
                { icon: Truck, label: 'Fast Delivery all across the country' },
                { icon: CreditCard, label: 'Safe Payment' },
                { icon: ShieldCheck, label: '100% Authentic Products' },
                { icon: BadgeCheck, label: 'Warranty as per company policy' },
              ].map((item, index) => (
                <div
                  key={item.label}
                  className={`flex items-center gap-3 px-4 py-2 text-sm text-muted-foreground md:py-3 ${
                    index === 0 ? '' : 'border-t border-input'
                  }`}
                >
                  <item.icon size={18} className="text-muted-foreground" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <h2 className="text-xl font-semibold text-foreground">You May Also Like</h2>

            <div className="space-y-2">
              {relatedProductsQuery.isLoading
                ? Array.from({ length: 2 }).map((_, index) => (
                    <div
                      key={`related-skeleton-${index}`}
                      className="h-32 animate-pulse rounded-md border border-input bg-white"
                    />
                  ))
                : null}

              {!relatedProductsQuery.isLoading && relatedProducts.length > 0
                ? relatedProducts.map((relatedProduct) => (
                    <article
                      key={relatedProduct.id}
                      className="rounded-md border border-input bg-white p-4"
                    >
                      <Link
                        to={`/product/${relatedProduct.slug}`}
                        className="flex items-center gap-4"
                      >
                        <img
                          sizes="64px"
                          srcSet={relatedProduct.primaryImage?.srcSet ?? undefined}
                          src={getProductImageUrl(relatedProduct)}
                          alt={relatedProduct.name}
                          className="h-16 w-16 shrink-0 object-contain"
                        />
                        <div className="min-w-0">
                          <h3 className="line-clamp-2 text-sm leading-tight font-medium text-foreground">
                            {relatedProduct.name}
                          </h3>
                          <p className="mt-2 text-base font-bold text-foreground">
                            {getProductDisplayPrice(
                              relatedProduct,
                              relatedProductsQuery.data?.currency ?? product?.currency
                            )}
                          </p>
                        </div>
                      </Link>
                    </article>
                  ))
                : null}

              {!relatedProductsQuery.isLoading && relatedProducts.length === 0 ? (
                <div className="rounded-md border border-input bg-white p-4 text-sm text-muted-foreground md:text-base">
                  No related products found.
                </div>
              ) : null}
            </div>
          </aside>

          <section className="min-w-0 rounded-md border border-input bg-white md:col-span-2 xl:self-start">
            <div className="border-b border-input px-4">
              <div className="flex flex-wrap items-start gap-x-4 sm:gap-x-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('description')}
                  className={`border-b-2 py-3 text-xs font-semibold sm:text-sm ${
                    activeTab === 'description'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-primary'
                  }`}
                >
                  Description
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('additional-information')}
                  className={`border-b-2 py-3 text-xs font-semibold sm:text-sm ${
                    activeTab === 'additional-information'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-primary'
                  }`}
                >
                  Additional information
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('qa')}
                  className={`border-b-2 py-3 text-xs font-semibold sm:text-sm ${
                    activeTab === 'qa'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-primary'
                  }`}
                >
                  Product QnA's
                </button>
              </div>
            </div>

            <div className="p-4 text-sm leading-7 text-foreground [&_.rich-text>:first-child]:mt-0!">
              {activeTab === 'description' ? (
                <div>
                  {product.description || product.shortDescription ? (
                    <RichText html={product.description || product.shortDescription || ''} />
                  ) : (
                    <p>Product description is currently unavailable.</p>
                  )}
                </div>
              ) : null}

              {/* Always on the page, so Google finds the links to the model and part pages. */}
              <div className="overflow-x-auto" hidden={activeTab !== 'additional-information'}>
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    <tr className="border-b border-input">
                      <th className="w-1/3 bg-muted px-3 py-2 text-left font-semibold text-foreground">
                        Weight
                      </th>
                      <td className="px-3 py-2">{weightLabel || 'N/A'}</td>
                    </tr>
                    <tr className="border-b border-input">
                      <th className="w-1/3 bg-muted px-3 py-2 text-left font-semibold text-foreground">
                        Dimensions
                      </th>
                      <td className="px-3 py-2">{dimensionsLabelWithUnit || 'N/A'}</td>
                    </tr>
                    {visibleAttributes.map((attribute) => (
                      <tr
                        key={`${attribute.name}-${attribute.value}`}
                        className="border-b border-input"
                      >
                        <th className="w-1/3 bg-muted px-3 py-2 text-left font-semibold text-foreground">
                          {attribute.name}
                        </th>
                        <td className="px-3 py-2">
                          {attribute.listPage ? (
                            <Link
                              to={getAttributePagePath(
                                attribute.listPage.type,
                                attribute.listPage.slug
                              )}
                              prefetch={false}
                              className="text-primary underline underline-offset-2 hover:no-underline"
                            >
                              {attribute.value}
                            </Link>
                          ) : (
                            attribute.value
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {activeTab === 'qa' ? (
                <div className="space-y-6">
                  <div className="rounded-md border border-input bg-primary/5 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          Ask a question about this product
                        </h3>
                        <p className="mt-1 text-sm leading-6 text-foreground">
                          Questions appear publicly only after an admin answers and approves them.
                        </p>
                      </div>
                      {user ? (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          Signed in
                        </span>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => navigate(getAuthPath('login'))}
                          variant="outline"
                        >
                          Sign in to ask
                        </Button>
                      )}
                    </div>

                    <div className="mt-4">
                      <Textarea
                        value={questionDraft}
                        onChange={(event) => {
                          setQuestionDraft(event.target.value);
                          setQaFeedback(null);
                        }}
                        placeholder="Write your question here"
                        className="min-h-[120px]"
                        maxLength={2000}
                      />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                          Registered users can submit questions. Max 2000 characters.
                        </p>
                        <Button
                          type="button"
                          disabled={createQuestionMutation.isPending}
                          onClick={() => {
                            void handleCreateQuestion();
                          }}
                        >
                          {createQuestionMutation.isPending ? 'Submitting...' : 'Submit Question'}
                        </Button>
                      </div>
                    </div>

                    {qaFeedback ? (
                      <p
                        className={`mt-3 rounded-md border px-3 py-2 text-sm ${
                          qaFeedback.tone === 'success'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {qaFeedback.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-foreground">
                        Customer Questions
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          void productQuestionsQuery.refetch();
                        }}
                        className="text-sm font-semibold text-primary hover:underline"
                      >
                        Refresh
                      </button>
                    </div>

                    {productQuestionsQuery.isLoading ? (
                      <div className="rounded-md border border-input bg-white px-4 py-6 text-sm text-muted-foreground">
                        Loading questions...
                      </div>
                    ) : null}

                    {!productQuestionsQuery.isLoading && productQuestionsError ? (
                      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
                        <p>{productQuestionsError}</p>
                      </div>
                    ) : null}

                    {!productQuestionsQuery.isLoading &&
                    !productQuestionsError &&
                    publicQuestions.length === 0 ? (
                      <div className="rounded-md border border-dashed border-input bg-primary/5 px-4 py-8 text-center">
                        <h4 className="text-base font-semibold text-foreground">
                          No approved questions yet
                        </h4>
                        <p className="mt-1 text-sm text-foreground">
                          Be the first to ask a question about this product.
                        </p>
                      </div>
                    ) : null}

                    {!productQuestionsQuery.isLoading &&
                    !productQuestionsError &&
                    publicQuestions.length > 0
                      ? publicQuestions.map((question) => {
                          const askerNameParts = [
                            question.asker.firstName,
                            question.asker.lastInitial ? `${question.asker.lastInitial}.` : null,
                          ].filter(Boolean);

                          return (
                            <article
                              key={question.id}
                              className="rounded-md border border-input bg-white p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm font-semibold text-foreground">
                                  {askerNameParts.join(' ') || 'Verified customer'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatQuestionDate(question.createdAt)}
                                </p>
                              </div>
                              <p className="mt-3 text-sm leading-7 text-foreground">
                                {question.content}
                              </p>

                              {question.answer ? (
                                <div className="mt-4 rounded-md border border-input bg-primary/5 p-4">
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                                      Team Printer Point
                                    </p>
                                    <span
                                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${getQuestionStatusClassName(
                                        question.answer.status
                                      )}`}
                                    >
                                      {toQuestionStatusLabel(question.answer.status)}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-sm leading-7 text-foreground">
                                    {question.answer.content}
                                  </p>
                                </div>
                              ) : null}
                            </article>
                          );
                        })
                      : null}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>
      {/* On phones it stands where other pages have the bottom menu. */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-input bg-white px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_10px_rgba(0,0,0,0.05)] ${
          isBuyBarVisible === null ? 'md:invisible' : isBuyBarVisible ? '' : 'invisible'
        }`}
      >
        <div className="mx-auto flex max-w-8xl items-center gap-2 md:gap-4">
          <img
            src={selectedImage?.url ?? FALLBACK_PRODUCT_IMAGE}
            srcSet={selectedImage?.srcSet ?? undefined}
            sizes="48px"
            alt=""
            loading="lazy"
            className="hidden h-12 w-12 shrink-0 rounded border border-input object-contain p-0.5 md:block"
          />
          <div className="hidden min-w-0 flex-1 md:block">
            <p className="truncate text-sm font-semibold text-foreground">{product.name}</p>
            {selectedVariationLabel ? (
              <p className="truncate text-xs text-muted-foreground">{selectedVariationLabel}</p>
            ) : null}
          </div>
          <div className="min-w-0 flex-1 leading-tight md:flex-none md:text-right">
            <p className="text-base font-bold text-primary">
              {priceLabel(hasPrice ? finalPrice : null)}
            </p>
            {hasPrice && discountPercent !== null ? (
              <p className="text-xs text-muted-foreground line-through">
                {priceLabel(regularPrice)}
              </p>
            ) : null}
          </div>
          {!inStock ? (
            <p className="text-sm font-semibold text-red-700">Out of stock</p>
          ) : !hasPrice ? (
            <Button asChild size="lg">
              <Link to="/contact">Contact us</Link>
            </Button>
          ) : (
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="max-md:w-12 max-md:px-0"
                disabled={addCartItemMutation.isPending || maxAddable === 0}
                onClick={() => {
                  void addToCart(false);
                }}
              >
                <ShoppingCart size={18} />
                <span className="max-md:sr-only">Add to cart</span>
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={addCartItemMutation.isPending || maxAddable === 0}
                onClick={() => {
                  void addToCart(true);
                }}
              >
                {addCartItemMutation.isPending ? 'Processing...' : 'Buy now'}
              </Button>
            </div>
          )}
        </div>
      </div>
      <DialogPrimitive.Root open={isImagePreviewOpen} onOpenChange={setIsImagePreviewOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay
            className="fixed inset-0 z-[120] bg-black/80"
            data-lenis-prevent=""
          />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            data-lenis-prevent=""
            className="fixed inset-3 z-[120] mx-auto max-w-6xl rounded-md bg-white p-3 outline-none md:inset-6 md:p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <DialogPrimitive.Title className="text-sm font-semibold text-foreground md:text-base">
                Image Preview
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-input text-foreground"
                aria-label="Close image preview"
              >
                <CircleX size={18} />
              </DialogPrimitive.Close>
            </div>
            <div className="relative h-[calc(100%-3rem)] [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:opacity-35">
              <Suspense
                fallback={
                  <PreviewPicture
                    images={images}
                    initialSlide={previewImageIndex}
                    productName={product.name}
                  />
                }
              >
                <ImagePreviewSlider
                  images={images}
                  initialSlide={previewImageIndex}
                  productName={product.name}
                />
              </Suspense>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </section>
  );
};

export default ProductDetail;
