import { env } from '@/config/env';
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';

import { Download, Loader2, RefreshCw, Repeat, SquarePen, Truck, XCircle } from 'lucide-react';
import { toast } from 'sonner';

const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getVariationLabel } from '@/helpers/catalog.helpers';
import { ApiError, handleApiError } from '@/helpers/error.helpers';
import { getDisplayStateForCountry } from '@/helpers/state.helpers';
import { useProductsQuery } from '@/hooks/useCatalog.hooks';
import {
  useCancelMyOrderMutation,
  useCreateOrderActionRequestMutation,
  useMyActionRequestsQuery,
  useMyOrderByIdQuery,
  useMyOrderTrackingQuery,
} from '@/hooks/useOrders.hooks';
import { useOrderTransactionsQuery, usePaymentBankDetailsQuery } from '@/hooks/usePayment.hooks';
import { useDownloadMyOrderInvoiceMutation } from '@/store/api/orderApi';
import type { CatalogProduct } from '@/types/catalog.types';
import type { OrderActionType, OrderDetail, OrderStatus, OrderSummary } from '@/types/order.types';

import { NoticeBanner, PanelShell } from './ProfileFormControls';
import ShipmentDetails from './ShipmentDetails';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatCurrency = (value: string | number, currency: string = 'INR'): string => {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  if (!Number.isFinite(parsed)) {
    return 'Rs 0.00';
  }

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(parsed);
  } catch {
    return `Rs ${INR_FORMATTER.format(parsed)}`;
  }
};

const formatTaxSlab = (value: string | null | undefined): string => {
  const parsed = Number.parseFloat(value ?? '');
  return Number.isFinite(parsed) ? `${parsed.toFixed(2)}%` : '-';
};

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return DATE_FORMATTER.format(parsed);
};

const formatStatus = (status: string): string =>
  status
    .replace(/_/g, ' ')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const formatPaymentMethod = (method: string | null | undefined): string => {
  if (!method) return 'Payment method not set';
  const lowercase = method.toLowerCase();
  if (lowercase === 'bacs') return 'Direct Bank Transfer';
  if (lowercase === 'cod') return 'Cash on Delivery';
  if (lowercase === 'upi') return 'UPI';
  if (lowercase === 'bank') return 'Bank transfer';
  if (lowercase === 'other') return 'Payment';
  return formatStatus(method);
};

/** Payments our team entered: the money came in outside the website. */
const MANUAL_GATEWAY_PREFIX = 'manual_';

const ORDER_STATUS_FILTER_OPTIONS: Array<{ value: OrderStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'ready_to_dispatch', label: 'Ready To Dispatch' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'returned', label: 'Returned' },
  { value: 'failed', label: 'Failed' },
];

const isOrderCancellable = (status: string): boolean => ['processing', 'on_hold'].includes(status);

/** From the moment it is booked, an order has a courier and a tracking number. */
const isOrderTrackable = (status: string): boolean =>
  ['ready_to_dispatch', 'shipped', 'delivered'].includes(status);

const isOrderActionRequestable = (status: string): boolean =>
  ['processing', 'on_hold'].includes(status);

const formatContact = (label: string, value: string | null | undefined): string =>
  value ? `${label}: ${value}` : '';

const formatAddress = (
  address: {
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    address1: string | null;
    address2: string | null;
    city: string | null;
    state: string | null;
    postcode: string | null;
    country: string;
  } | null
): string => {
  if (!address) {
    return '-';
  }

  const name = `${address.firstName ?? ''} ${address.lastName ?? ''}`.trim();
  const line = [address.address1, address.address2].filter(Boolean).join(', ');
  const locality = [
    address.city,
    getDisplayStateForCountry(address.state, address.country),
    address.postcode,
  ]
    .filter(Boolean)
    .join(', ');
  const company = address.company ?? '';
  return [name, company, line, locality, address.country].filter(Boolean).join(' | ') || '-';
};

const getStatusClasses = (status: string): string => {
  if (status === 'delivered') {
    return 'border-[#b9e7c8] bg-[#eefbf2] text-[#166534]';
  }
  if (
    status === 'cancelled' ||
    status === 'failed' ||
    status === 'refunded' ||
    status === 'returned'
  ) {
    return 'border-[#f2c2c6] bg-[#fff5f5] text-[#b42318]';
  }
  if (['processing', 'on_hold', 'ready_to_dispatch', 'shipped'].includes(status)) {
    return 'border-[#d7e5f5] bg-[#f5f9ff] text-[#24548b]';
  }
  return 'border-[#e4e8f1] bg-[#f8fafc] text-[#5f6b7c]';
};

const getActionRequestStatusClasses = (status: string): string => {
  if (status === 'approved') {
    return 'border-[#b9e7c8] bg-[#eefbf2] text-[#166534]';
  }

  if (status === 'rejected') {
    return 'border-[#f2c2c6] bg-[#fff5f5] text-[#b42318]';
  }

  return 'border-[#d7e5f5] bg-[#f5f9ff] text-[#24548b]';
};

const parseOrderIdParam = (value: string | null): number | null => {
  if (!value) {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const formatQuantityChange = (oldQuantity: number, newQuantity: number): string => {
  if (oldQuantity === newQuantity) {
    return `Qty ${newQuantity}`;
  }

  return `Qty ${oldQuantity} -> ${newQuantity}`;
};

const getOrderActionRequestErrorMessage = (error: unknown): string => {
  const parsedError = handleApiError(error);

  if (
    parsedError instanceof ApiError &&
    parsedError.statusCode === 409 &&
    /pending\s+(cancel|modify|replace)\s+request already exists/i.test(parsedError.message)
  ) {
    const matchedActionType = parsedError.message.match(
      /pending\s+(cancel|modify|replace)\s+request/i
    )?.[1];
    const actionLabel =
      matchedActionType === 'cancel'
        ? 'cancellation'
        : matchedActionType === 'modify'
          ? 'modification'
          : 'replacement';

    return `A pending ${actionLabel} request already exists for this order. Open the existing request below instead of submitting another one.`;
  }

  return parsedError.message;
};

type RequestDraftActionType = Exclude<OrderActionType, 'cancel'>;
const REPLACEMENT_PRODUCT_SUGGESTION_LIMIT = 20;

type ActionRequestDraftItem = {
  id: number;
  productId: number | null;
  variationId: number | null;
  name: string;
  sku: string | null;
  variation?: {
    id: number;
    sku: string | null;
    attributes: {
      attributeName: string;
      value: string;
    }[];
  } | null;
  unitPrice: string;
  gstRate: string;
  imageUrl: string | null;
  oldQuantity: number;
  newQuantity: number;
  selected: boolean;
  replacementSearchTerm: string;
  replacementProductId: number | null;
  replacementProductName: string;
  replacementProductImageUrl?: string;
  replacementProductPrice?: string;
  note: string;
};

type ActionRequestDraft = {
  orderId: number;
  orderNumber: string;
  actionType: RequestDraftActionType;
  reason: string;
  items: ActionRequestDraftItem[];
};

const createActionRequestDraft = (
  order: OrderDetail,
  actionType: RequestDraftActionType
): ActionRequestDraft => {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    actionType,
    reason: '',
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      variationId: item.variationId,
      name: item.name,
      sku: item.sku,
      variation: item.variation ?? null,
      unitPrice: item.unitPrice,
      gstRate: item.gstRate,
      imageUrl: item.product?.primaryImage?.url || null,
      oldQuantity: item.quantity,
      newQuantity: item.quantity,
      selected: false,
      replacementSearchTerm: '',
      replacementProductId: null,
      replacementProductName: '',
      replacementProductImageUrl: undefined,
      replacementProductPrice: undefined,
      note: '',
    })),
  };
};

interface ReplacementProductPickerProps {
  item: ActionRequestDraftItem;
  onSelectProduct: (product: CatalogProduct) => void;
}

const ReplacementProductPicker: React.FC<ReplacementProductPickerProps> = ({
  item,
  onSelectProduct,
}) => {
  const [page, setPage] = React.useState(1);
  const [accumulatedProducts, setAccumulatedProducts] = React.useState<CatalogProduct[]>([]);
  const normalizedSearchTerm = item.replacementSearchTerm.trim();

  React.useEffect(() => {
    setPage(1);
    setAccumulatedProducts([]);
  }, [normalizedSearchTerm]);

  const replacementProductsQuery = useProductsQuery({
    page,
    limit: REPLACEMENT_PRODUCT_SUGGESTION_LIMIT,
    sortBy: 'name:asc',
    ...(normalizedSearchTerm ? { search: normalizedSearchTerm } : {}),
  });

  React.useEffect(() => {
    if (replacementProductsQuery.data?.results) {
      if (page === 1) {
        setAccumulatedProducts(replacementProductsQuery.data.results);
      } else {
        setAccumulatedProducts((prev) => {
          const newProducts = replacementProductsQuery.data!.results.filter(
            (p) => !prev.some((existing) => existing.id === p.id)
          );
          return [...prev, ...newProducts];
        });
      }
    }
  }, [replacementProductsQuery.data, page]);

  const totalPages = replacementProductsQuery.data?.totalPages ?? 1;
  const isFetchingMore = replacementProductsQuery.isFetching && page > 1;

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 50) {
      if (!replacementProductsQuery.isFetching && page < totalPages) {
        setPage((p) => p + 1);
      }
    }
  };

  const replacementProducts = accumulatedProducts;

  return (
    <div className="w-full min-w-0 space-y-2">
      <div className="rounded-md border border-[#d7dfed] bg-white">
        <p className="border-b border-[#edf1f7] px-3 py-2 text-[0.78rem] font-medium text-[#5f6b7c]">
          {normalizedSearchTerm ? 'Matching products' : 'Suggested products'}
        </p>

        {replacementProductsQuery.isFetching && replacementProducts.length === 0 ? (
          <div className="flex items-center gap-2 px-3 py-3 text-[0.82rem] text-[#5f6b7c]">
            <Loader2 size={14} className="animate-spin" />
            Loading products...
          </div>
        ) : replacementProductsQuery.error ? (
          <p className="px-3 py-3 text-[0.82rem] text-[#b42318]">
            {handleApiError(replacementProductsQuery.error).message}
          </p>
        ) : replacementProducts.length > 0 ? (
          <div className="max-h-80 overflow-x-hidden overflow-y-auto" onScroll={handleScroll}>
            {replacementProducts.map((product) => {
              const isSelected = item.replacementProductId === product.id;
              const imageUrl = product.primaryImage?.url || productPlaceholderImage;

              return (
                <div
                  key={product.id}
                  className={`flex w-full cursor-pointer items-center gap-3 border-b border-[#edf1f7] px-4 py-3 text-left transition last:border-b-0 ${
                    isSelected ? 'bg-[#f4f9ff]' : 'hover:bg-[#f8fafc]'
                  }`}
                  onClick={() => onSelectProduct(product)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onSelectProduct(product);
                    }
                  }}
                >
                  <div
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected ? 'border-[#24548b] bg-[#24548b]' : 'border-[#cbd5e1] bg-white'
                    }`}
                  >
                    {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                  </div>

                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-[#e2e8f0] bg-[#f8fafc]">
                    <img
                      src={imageUrl}
                      alt={product.name}
                      className="h-full w-full object-contain p-0.5"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <p
                      className={`truncate text-sm font-medium ${isSelected ? 'text-[#24548b]' : 'text-[#1e293b]'}`}
                    >
                      {product.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#64748b]">
                      ID: #{product.id} | SKU: {product.slug || '-'}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-[#0f172a]">
                      {product.salePrice || product.price
                        ? new Intl.NumberFormat('en-IN', {
                            style: 'currency',
                            currency: 'INR',
                            minimumFractionDigits: 0,
                          }).format(Number(product.salePrice || product.price))
                        : '-'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748b]">
                      {product.stockStatus === 'in_stock'
                        ? 'In Stock'
                        : product.stockStatus === 'out_of_stock'
                          ? 'Out of Stock'
                          : product.stockStatus || '-'}
                    </p>
                  </div>
                </div>
              );
            })}
            {isFetchingMore && (
              <div className="flex w-full items-center justify-center py-3 text-xs text-[#64748b]">
                <Loader2 size={14} className="mr-2 animate-spin" />
                Loading more products...
              </div>
            )}
          </div>
        ) : (
          <p className="px-3 py-3 text-[0.82rem] text-[#5f6b7c]">No products found.</p>
        )}
      </div>
    </div>
  );
};

interface OrdersPanelProps {
  orders: OrderSummary[];
  selectedStatus: OrderStatus | 'all';
  totalResults: number;
  isLoading: boolean;
  /** More orders exist beyond those loaded; the list asks for them on scroll. */
  hasMore: boolean;
  isFetchingMore: boolean;
  errorMessage: string | null;
  onLoadMore: () => void;
  onRefresh: () => void;
  onStatusChange: (status: OrderStatus | 'all') => void;
}

const OrdersPanel: React.FC<OrdersPanelProps> = ({
  orders,
  selectedStatus,
  totalResults,
  isLoading,
  hasMore,
  isFetchingMore,
  errorMessage,
  onLoadMore,
  onRefresh,
  onStatusChange,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requestDraft, setRequestDraft] = React.useState<ActionRequestDraft | null>(null);
  const navigate = useNavigate();
  const [actionMessage, setActionMessage] = React.useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const selectedOrderId = React.useMemo(
    () => parseOrderIdParam(searchParams.get('orderId')),
    [searchParams]
  );
  const showThankYouMessage = selectedOrderId !== null && searchParams.get('thankYou') === '1';

  React.useEffect(() => {
    if (showThankYouMessage) {
      toast.success('Order placed successfully');
      setSearchParams(
        (prev) => {
          const newParams = new URLSearchParams(prev);
          newParams.delete('thankYou');
          return newParams;
        },
        { replace: true }
      );
    }
  }, [showThankYouMessage, setSearchParams]);

  const summaryActionRequestsQuery = useMyActionRequestsQuery(
    {
      page: 1,
      limit: 10,
    },
    !selectedOrderId
  );
  const detailActionRequestsQuery = useMyActionRequestsQuery(
    {
      page: 1,
      limit: 50,
      ...(selectedOrderId ? { orderId: selectedOrderId } : {}),
    },
    Boolean(selectedOrderId)
  );
  const orderDetailQuery = useMyOrderByIdQuery(
    selectedOrderId ?? undefined,
    Boolean(selectedOrderId)
  );
  const transactionsQuery = useOrderTransactionsQuery(
    selectedOrderId ?? undefined,
    Boolean(selectedOrderId)
  );
  const cancelOrderMutation = useCancelMyOrderMutation();
  const createOrderActionRequestMutation = useCreateOrderActionRequestMutation();

  const selectedOrder = orderDetailQuery.data;
  // Only an order booked with a courier has a shipment (and maybe parcel photos).
  const hasShipment = ['ready_to_dispatch', 'shipped', 'delivered', 'returned'].includes(
    selectedOrder?.status ?? ''
  );
  const shipmentQuery = useMyOrderTrackingQuery(selectedOrderId ?? undefined, hasShipment);
  // An order on hold with an unsettled token owes money - show that row in red,
  // not the green reserved for a token that has actually been collected.
  const codTokenPaid =
    selectedOrder?.codTokenStatus === 'paid_online' ||
    selectedOrder?.codTokenStatus === 'paid_offline';

  // A change made a paid order dearer: the rest can be paid online or by bank transfer.
  const remainingToPay = Number(selectedOrder?.remainingAmount ?? 0);
  const showBankDetails =
    remainingToPay > 0 ||
    (selectedOrder?.status === 'on_hold' && selectedOrder?.paymentMethod === 'bacs');
  const { data: bankDetail } = usePaymentBankDetailsQuery('domestic', showBankDetails);

  // Order slip download. The document is rendered server-side and returned as HTML, so
  // this is the same file the admin panel downloads rather than a lookalike rebuilt here.
  const [downloadOrderInvoice] = useDownloadMyOrderInvoiceMutation();
  const [slipOrderId, setSlipOrderId] = React.useState<number | null>(null);
  const [slipError, setSlipError] = React.useState<string | null>(null);

  // Opened as a page, not saved as a .html file: iOS shows a downloaded .html in Quick
  // Look, which never loads remote images. Print > Save as PDF still gives a copy.
  // Load the next batch when the bottom of the list comes into view. Native
  // IntersectionObserver - fires on window scroll, no scroll listener needed.
  const loadMoreRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMore || isFetchingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore();
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isFetchingMore, onLoadMore, orders.length]);

  // Same page the "Pay now" link in the payment-pending email opens (views/PayOrder).
  // It strips any leading "#" from the order number itself.
  const goToPayNow = (orderNumber: string) =>
    navigate(`/checkout/payment/${encodeURIComponent(orderNumber)}`);

  const handleDownloadSlip = async (orderId: number): Promise<void> => {
    setSlipOrderId(orderId);
    setSlipError(null);
    // Opened before the await: iOS only allows a new tab inside the tap itself. Null when
    // blocked (e.g. the email-link path below, which has no tap) - then use this tab.
    const tab = window.open('', '_blank');
    try {
      const blob = await downloadOrderInvoice(orderId).unwrap();
      const url = URL.createObjectURL(new Blob([blob], { type: 'text/html' }));
      if (tab) tab.location.href = url;
      else window.location.assign(url);
      // The tab needs the URL until it has loaded; a minute is ample.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      tab?.close();
      setSlipError(handleApiError(error).message);
    } finally {
      setSlipOrderId(null);
    }
  };
  // Arriving from the "Download Order Slip" button in an order email: fire the
  // download once, then drop the flag so a refresh does not re-trigger it.
  const slipRequested = selectedOrderId !== null && searchParams.get('slip') === '1';
  React.useEffect(() => {
    if (!slipRequested || selectedOrderId === null) return;
    const next = new URLSearchParams(searchParams);
    next.delete('slip');
    setSearchParams(next, { replace: true });
    void handleDownloadSlip(selectedOrderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slipRequested, selectedOrderId]);

  const recentActionRequests = React.useMemo(
    () => summaryActionRequestsQuery.data?.results ?? [],
    [summaryActionRequestsQuery.data]
  );
  const selectedOrderActionRequests = React.useMemo(
    () => detailActionRequestsQuery.data?.results ?? [],
    [detailActionRequestsQuery.data]
  );
  const activeRequestDraft =
    requestDraft && selectedOrder && requestDraft.orderId === selectedOrder.id
      ? requestDraft
      : null;
  const orderDetailError = orderDetailQuery.error
    ? handleApiError(orderDetailQuery.error).message
    : null;
  const actionRequestsError = (
    selectedOrderId ? detailActionRequestsQuery.error : summaryActionRequestsQuery.error
  )
    ? handleApiError(
        selectedOrderId ? detailActionRequestsQuery.error : summaryActionRequestsQuery.error
      ).message
    : null;
  const transactionsError = transactionsQuery.error
    ? handleApiError(transactionsQuery.error).message
    : null;

  React.useEffect(() => {
    if (!selectedOrderId) {
      setRequestDraft(null);
    }
  }, [selectedOrderId]);

  const openOrderDetails = React.useCallback(
    (orderId: number) => {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('orderId', String(orderId));
      nextParams.delete('thankYou');
      setSearchParams(nextParams, { replace: false });
    },
    [searchParams, setSearchParams]
  );

  const closeOrderDetails = React.useCallback(() => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('orderId');
    nextParams.delete('thankYou');
    setSearchParams(nextParams, { replace: false });
    setRequestDraft(null);
  }, [searchParams, setSearchParams]);

  const handleCancelOrder = async (orderId: number, orderNumber: string) => {
    const confirmed = window.confirm(`Cancel order ${orderNumber}?`);
    if (!confirmed) {
      return;
    }

    setActionMessage(null);

    try {
      await cancelOrderMutation.mutateAsync(orderId);
      setActionMessage({
        tone: 'success',
        message: `Cancellation request submitted for order ${orderNumber}.`,
      });
      onRefresh();

      if (selectedOrderId === orderId) {
        void orderDetailQuery.refetch();
        void transactionsQuery.refetch();
      }
    } catch (error) {
      setActionMessage({
        tone: 'error',
        message: getOrderActionRequestErrorMessage(error),
      });
    }
  };

  const openActionRequestDraft = (order: OrderDetail, actionType: RequestDraftActionType) => {
    setActionMessage(null);
    setRequestDraft(createActionRequestDraft(order, actionType));
  };

  const updateRequestReason = (value: string) => {
    setRequestDraft((current) => (current ? { ...current, reason: value } : current));
  };

  const updateRequestItem = (
    itemId: number,
    updater: (item: ActionRequestDraftItem) => ActionRequestDraftItem
  ) => {
    setRequestDraft((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item) => (item.id === itemId ? updater(item) : item)),
          }
        : current
    );
  };

  const handleSubmitActionRequest = async () => {
    if (!requestDraft) {
      return;
    }

    setActionMessage(null);

    try {
      if (requestDraft.actionType === 'modify') {
        const changedItems = requestDraft.items.filter(
          (item) => item.newQuantity !== item.oldQuantity || item.note.trim()
        );

        if (!changedItems.length) {
          setActionMessage({
            tone: 'error',
            message:
              'Update at least one item quantity or note before submitting a modify request.',
          });
          return;
        }

        await createOrderActionRequestMutation.mutateAsync({
          orderId: requestDraft.orderId,
          payload: {
            actionType: 'modify',
            ...(requestDraft.reason.trim() ? { reason: requestDraft.reason.trim() } : {}),
            items: changedItems.map((item) => ({
              ...(item.productId ? { productId: item.productId } : {}),
              ...(item.variationId ? { variationId: item.variationId } : {}),
              name: item.name,
              oldQuantity: item.oldQuantity,
              newQuantity: item.newQuantity,
              ...(item.note.trim() ? { note: item.note.trim() } : {}),
            })),
          },
        });

        setActionMessage({
          tone: 'success',
          message: `Modify request submitted for order ${requestDraft.orderNumber}.`,
        });
      } else {
        const selectedItems = requestDraft.items.filter((item) => item.selected);

        if (!selectedItems.length) {
          setActionMessage({
            tone: 'error',
            message: 'Select at least one item to request a replacement.',
          });
          return;
        }

        const missingReplacementProduct = selectedItems.find((item) => !item.replacementProductId);
        if (missingReplacementProduct) {
          setActionMessage({
            tone: 'error',
            message: `Select a replacement product for ${missingReplacementProduct.name}.`,
          });
          return;
        }

        const invalidReplacementQuantity = selectedItems.find((item) => item.newQuantity < 1);
        if (invalidReplacementQuantity) {
          setActionMessage({
            tone: 'error',
            message: `Enter a valid quantity for ${invalidReplacementQuantity.name}.`,
          });
          return;
        }

        await createOrderActionRequestMutation.mutateAsync({
          orderId: requestDraft.orderId,
          payload: {
            actionType: 'replace',
            ...(requestDraft.reason.trim() ? { reason: requestDraft.reason.trim() } : {}),
            items: selectedItems.map((item) => ({
              ...(item.productId ? { productId: item.productId } : {}),
              ...(item.variationId ? { variationId: item.variationId } : {}),
              name: item.name,
              oldQuantity: item.oldQuantity,
              newQuantity: item.newQuantity,
              newProductId: item.replacementProductId as number,
              newProductName: item.replacementProductName || undefined,
              ...(item.note.trim() ? { note: item.note.trim() } : {}),
            })),
          },
        });

        setActionMessage({
          tone: 'success',
          message: `Replace request submitted for order ${requestDraft.orderNumber}.`,
        });
      }

      setRequestDraft(null);
      if (selectedOrderId) {
        await detailActionRequestsQuery.refetch();
      } else {
        await summaryActionRequestsQuery.refetch();
      }
      if (selectedOrderId) {
        await orderDetailQuery.refetch();
      }
    } catch (error) {
      setActionMessage({
        tone: 'error',
        message: handleApiError(error).message,
      });
    }
  };

  return (
    <PanelShell
      title={
        selectedOrderId
          ? selectedOrder?.orderNumber
            ? `Order Details: ${selectedOrder.orderNumber}`
            : 'Order Details'
          : 'My Orders'
      }
    >
      {!selectedOrderId ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[0.9rem] text-[#7e8795]">
                {totalResults === 1 ? '1 order found' : `${totalResults} orders found`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedStatus}
                onValueChange={(value) => onStatusChange(value as OrderStatus | 'all')}
              >
                <SelectTrigger className="h-8 min-w-[150px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  {ORDER_STATUS_FILTER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="xs" onClick={onRefresh}>
                <RefreshCw size={14} />
                Refresh
              </Button>
            </div>
          </div>

          {errorMessage ? <NoticeBanner tone="error" message={errorMessage} /> : null}
          {slipError ? <NoticeBanner tone="error" message={slipError} /> : null}
          {actionMessage ? <NoticeBanner {...actionMessage} /> : null}

          {isLoading ? (
            <div className="flex min-h-[160px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
              <Loader2 size={18} className="mr-2 animate-spin" />
              Loading orders...
            </div>
          ) : orders.length > 0 ? (
            <div className="space-y-3">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-[10px] border border-[#e6edf4] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[0.95rem] font-semibold text-[#303642]">
                        {order.orderNumber}
                      </h3>
                      <p className="mt-1 text-[0.85rem] text-[#7e8795]">
                        {formatDate(order.createdAt)} | {order.itemCount} item
                        {order.itemCount === 1 ? '' : 's'}
                      </p>
                      <p className="mt-2 text-[0.88rem] text-[#5f6b7c]">
                        {order.paymentMethodTitle || formatPaymentMethod(order.paymentMethod)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[0.95rem] font-semibold text-[#2f343d]">
                        {formatCurrency(order.total, order.currency)}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(order.status)}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                      <div className="mt-3 flex flex-wrap justify-end gap-2">
                        {order.status === 'pending' || Number(order.remainingAmount) > 0 ? (
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => goToPayNow(order.orderNumber)}
                          >
                            Pay Now
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => openOrderDetails(order.id)}
                        >
                          View Details
                        </Button>
                        {/* List rows only carry the order summary, which lacks the items
                            and tax figures a slip needs - so fetch the full order first,
                            then build it. */}
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={slipOrderId === order.id}
                          onClick={() => void handleDownloadSlip(order.id)}
                        >
                          {slipOrderId === order.id ? (
                            <Loader2 size={14} className="mr-1.5 animate-spin" />
                          ) : (
                            <Download size={14} className="mr-1.5" />
                          )}
                          Order Slip
                        </Button>
                        {isOrderTrackable(order.status) ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              navigate(`/track-order/${encodeURIComponent(order.orderNumber)}`)
                            }
                          >
                            <Truck size={14} className="mr-1.5" />
                            Track
                          </Button>
                        ) : null}
                        {isOrderCancellable(order.status) ? (
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                // Navigate to details to perform modify, since modify requires item list
                                openOrderDetails(order.id);
                              }}
                            >
                              Modify Order
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                void handleCancelOrder(order.id, order.orderNumber);
                              }}
                              disabled={
                                cancelOrderMutation.isPending &&
                                cancelOrderMutation.variables === order.id
                              }
                            >
                              {cancelOrderMutation.isPending &&
                              cancelOrderMutation.variables === order.id
                                ? 'Submitting...'
                                : order.paymentMethod !== 'cod' && order.paymentMethod !== 'bacs'
                                  ? 'Cancel and Refund Order'
                                  : 'Cancel Order'}
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              ))}

              {/* Sentinel: when it scrolls into view, the next batch of orders loads. */}
              {hasMore ? (
                <div
                  ref={loadMoreRef}
                  className="flex items-center justify-center py-4 text-[0.88rem] text-[#5f6b7c]"
                >
                  {isFetchingMore ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Loading more orders...
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
              <h3 className="text-[1rem] font-semibold text-[#2f343d]">No orders yet</h3>
              <p className="mt-1 text-[0.9rem] text-[#7e8795]">
                Your orders will appear here after checkout.
              </p>
            </div>
          )}

          <div className="rounded-[12px] border border-[#e6edf4] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[0.98rem] font-semibold text-[#2f343d]">
                  Recent Action Requests
                </h3>
                <p className="mt-1 text-[0.84rem] text-[#7e8795]">
                  Cancellation, modify, and replace requests submitted from your orders.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  void summaryActionRequestsQuery.refetch();
                }}
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
            </div>

            {actionRequestsError ? (
              <NoticeBanner tone="error" message={actionRequestsError} />
            ) : null}

            {summaryActionRequestsQuery.isLoading ? (
              <div className="mt-4 flex items-center text-[0.88rem] text-[#657084]">
                <Loader2 size={16} className="mr-2 animate-spin" />
                Loading action requests...
              </div>
            ) : recentActionRequests.length > 0 ? (
              <div className="mt-4 space-y-3">
                {recentActionRequests.map((request) => (
                  <article
                    key={request.id}
                    className="rounded-[10px] border border-[#edf1f7] px-3 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[0.88rem] font-semibold text-[#303642]">
                          {request.orderNumber} | {formatStatus(request.actionType)}
                        </p>
                        <p className="mt-1 text-[0.8rem] text-[#7e8795]">
                          Submitted {formatDate(request.createdAt)}
                          {request.reviewedAt
                            ? ` | Reviewed ${formatDate(request.reviewedAt)}`
                            : ''}
                        </p>
                      </div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getActionRequestStatusClasses(request.status)}`}
                      >
                        {formatStatus(request.status)}
                      </span>
                    </div>
                    {request.reason ? (
                      <p className="mt-2 text-[0.84rem] text-[#5f6b7c]">{request.reason}</p>
                    ) : null}
                    {request.adminNote ? (
                      <p className="mt-2 text-[0.8rem] text-[#24548b]">
                        Admin note: {request.adminNote}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-[0.88rem] text-[#5f6b7c]">
                No action requests submitted yet.
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="min-w-0 rounded-[12px] border border-[#e6edf4] bg-white">
          <div className="min-w-0 border-b border-[#edf1f7] px-5 py-4">
            <div className="mb-4 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  closeOrderDetails();
                }}
              >
                &larr; Back to Orders
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    if (selectedOrderId) {
                      void orderDetailQuery.refetch();
                      void transactionsQuery.refetch();
                      void detailActionRequestsQuery.refetch();
                      if (hasShipment) void shipmentQuery.refetch();
                    }
                  }}
                  disabled={
                    !selectedOrderId ||
                    orderDetailQuery.isFetching ||
                    transactionsQuery.isFetching ||
                    detailActionRequestsQuery.isFetching
                  }
                >
                  {orderDetailQuery.isFetching ||
                  transactionsQuery.isFetching ||
                  detailActionRequestsQuery.isFetching
                    ? 'Refreshing...'
                    : 'Refresh Details'}
                </Button>
                {selectedOrderId ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      closeOrderDetails();
                    }}
                  >
                    Close
                  </Button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="mt-1 text-[0.84rem] text-[#7e8795]">
                  {selectedOrder
                    ? `Created ${formatDate(selectedOrder.createdAt)} | Updated ${formatDate(selectedOrder.updatedAt)} | ${formatStatus(selectedOrder.status)}`
                    : 'Select an order from the list to view details here.'}
                </p>
              </div>
              {selectedOrder ? (
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === 'pending' || remainingToPay > 0 ? (
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => goToPayNow(selectedOrder.orderNumber)}
                    >
                      Pay Now
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={slipOrderId === selectedOrder.id}
                    onClick={() => void handleDownloadSlip(selectedOrder.id)}
                  >
                    <Download size={14} className="mr-1.5" />
                    Download Order Slip
                  </Button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-4 px-5 py-4">
            {orderDetailQuery.isLoading ? (
              <div className="flex min-h-[220px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
                <Loader2 size={18} className="mr-2 animate-spin" />
                Loading order details...
              </div>
            ) : orderDetailError ? (
              <NoticeBanner tone="error" message={orderDetailError} />
            ) : selectedOrder ? (
              <>
                {hasShipment ? (
                  <section className="overflow-hidden rounded-[10px] border border-[#e6edf4] bg-white">
                    <h3 className="px-5 py-3 text-[0.95rem] font-semibold text-[#303642]">
                      Shipment
                    </h3>
                    <ShipmentDetails query={shipmentQuery} />
                  </section>
                ) : null}
                <div className="rounded-[10px] border border-[#e6edf4] bg-white p-4">
                  <div className="grid grid-cols-1 gap-3 border-b border-[#c9c9c9] py-3 md:grid-cols-2">
                    <div>
                      <p className="text-[0.74rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                        Shipping Address
                      </p>
                      <p className="mt-1 text-[0.85rem] leading-6 whitespace-pre-wrap text-[#2f343d]">
                        {formatAddress(selectedOrder.shippingAddress)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[0.74rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                        Billing Address
                      </p>
                      <p className="mt-1 text-[0.85rem] leading-6 whitespace-pre-wrap text-[#2f343d]">
                        {formatAddress(selectedOrder.billingAddress)}
                      </p>
                      {selectedOrder.billingGstin ? (
                        <p className="text-[0.85rem] leading-6 text-[#2f343d]">
                          GSTIN: {selectedOrder.billingGstin}
                        </p>
                      ) : null}
                      <p className="mt-2 text-[0.82rem] leading-6 text-[#5f6b7c]">
                        {[
                          formatContact('Phone', selectedOrder.billingAddress.phone),
                          formatContact('Email', selectedOrder.billingAddress.email),
                        ]
                          .filter(Boolean)
                          .join(' | ') || '-'}
                      </p>
                    </div>
                  </div>

                  {remainingToPay > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c9c9c9] py-4">
                      <div>
                        <p className="text-[0.95rem] font-semibold text-[#dc2626]">
                          Remaining to pay: {formatCurrency(remainingToPay, selectedOrder.currency)}
                        </p>
                        <p className="mt-1 text-[0.82rem] text-[#5f6b7c]">
                          Your order was changed and the total is now higher. We will process it
                          once the remaining amount is paid.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="xs"
                        onClick={() => goToPayNow(selectedOrder.orderNumber)}
                      >
                        Pay Now
                      </Button>
                    </div>
                  ) : null}

                  {showBankDetails && bankDetail && (
                    <div className="border-b border-[#c9c9c9] py-4">
                      <h4 className="text-[0.85rem] font-semibold text-[#1e0000]">
                        {remainingToPay > 0
                          ? 'You can also pay the remaining amount via RTGS or NEFT to the given bank details. After'
                          : 'Please make payment via RTGS or NEFT to the given bank details. After'}{' '}
                        depositing, please share the following details with us at{' '}
                        <a
                          href="mailto:etasigroup@gmail.com"
                          className="underline hover:text-blue-600"
                        >
                          etasigroup@gmail.com
                        </a>
                        :
                      </h4>
                      <ul className="mt-2 list-inside list-disc pl-2 text-[0.85rem] leading-6 text-[#2f343d]">
                        <li>Amount</li>
                        <li>Date of Transfer</li>
                        <li>RTGS/NEFT Reference No.</li>
                      </ul>
                      {remainingToPay > 0 ? null : (
                        <p className="mt-1 text-[0.8rem] text-[#b42318]">
                          * Note - If payment is not done within 12 hours, the order will be
                          cancelled.
                        </p>
                      )}

                      <div className="mt-4 flex flex-col gap-6 md:flex-row">
                        <div className="flex-1">
                          <p className="text-[0.74rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                            Our Bank Details
                          </p>
                          <div className="mt-2 text-[0.85rem] leading-6 text-[#2f343d]">
                            <p className="font-semibold uppercase">{bankDetail.beneficiaryName}:</p>
                            <ul className="mt-1 list-inside list-disc space-y-0.5 pl-2">
                              <li>
                                Bank: <span className="font-medium">{bankDetail.bankName}</span>
                              </li>
                              <li>
                                Account number:{' '}
                                <span className="font-medium">
                                  {bankDetail.accountNumber} ({bankDetail.accountType})
                                </span>
                              </li>
                              <li>
                                IFSC: <span className="font-medium">{bankDetail.ifscCode}</span>
                              </li>
                              {bankDetail.branch && (
                                <li>
                                  Branch: <span className="font-medium">{bankDetail.branch}</span>
                                </li>
                              )}
                              {'upiId' in bankDetail &&
                                (bankDetail as { upiId?: string; qrCode?: string }).upiId && (
                                  <li>
                                    UPI ID:{' '}
                                    <span className="font-medium">
                                      {(bankDetail as { upiId?: string; qrCode?: string }).upiId}
                                    </span>
                                  </li>
                                )}
                            </ul>
                          </div>
                        </div>

                        {'qrCode' in bankDetail &&
                          (bankDetail as { upiId?: string; qrCode?: string }).qrCode && (
                            <div className="shrink-0">
                              <p className="mb-2 text-[0.74rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                                Scan to Pay
                              </p>
                              <img
                                src={
                                  (
                                    bankDetail as { upiId?: string; qrCode?: string }
                                  ).qrCode!.startsWith('http')
                                    ? (bankDetail as { upiId?: string; qrCode?: string }).qrCode
                                    : `${env.API_BASE_URL.replace(/\/+$/, '')}/${(bankDetail as { upiId?: string; qrCode?: string }).qrCode!.replace(/^\/+/, '')}`
                                }
                                alt="QR Code"
                                className="h-32 w-32 rounded border border-[#e6edf4] bg-white object-contain p-1"
                              />
                            </div>
                          )}
                      </div>
                    </div>
                  )}

                  <div className="pt-3">
                    <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                      Order Items
                    </p>
                    <div className="mt-3 overflow-hidden border border-[#c9c9c9]">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="text-[0.72rem] font-semibold tracking-[0.08em] text-[#5f6b7c] uppercase">
                            <th className="border-b border-[#c9c9c9] px-3 py-2">Item</th>
                            <th className="border-b border-[#c9c9c9] px-3 py-2">Qty</th>
                            <th className="border-b border-[#c9c9c9] px-3 py-2 text-right">
                              Unit Price
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedOrder.items.map((item) => (
                            <tr key={item.id}>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 align-top">
                                <div className="flex items-start gap-3">
                                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-[#c9c9c9] bg-white">
                                    <img
                                      src={
                                        item.product?.primaryImage?.url || productPlaceholderImage
                                      }
                                      alt={item.name}
                                      className="h-full w-full object-contain p-1"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[0.88rem] font-semibold text-[#303642]">
                                      {item.name}
                                    </p>
                                    {item.variation ? (
                                      <p className="mt-0.5 text-[0.78rem] text-[#64748b]">
                                        {getVariationLabel(item.variation)}
                                      </p>
                                    ) : null}
                                    {item.sku ? (
                                      <p className="mt-0.5 text-[0.78rem] text-[#7e8795]">
                                        SKU: {item.sku}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-[0.86rem] text-[#2f343d]">
                                {item.quantity}
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-right text-[0.86rem] text-[#2f343d]">
                                {(() => {
                                  const gstRate = Number(item.gstRate) || 0;
                                  const unitPriceIncl = Number(item.unitPrice) || 0;
                                  const unitPriceExcl = unitPriceIncl / (1 + gstRate / 100);
                                  return formatCurrency(unitPriceExcl, selectedOrder.currency);
                                })()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr>
                            <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                              Subtotal:
                            </th>
                            <td
                              className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                              colSpan={2}
                            >
                              {formatCurrency(
                                selectedOrder.taxableSubtotal ?? selectedOrder.subtotal,
                                selectedOrder.currency
                              )}
                            </td>
                          </tr>
                          <tr>
                            <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                              Shipping:
                            </th>
                            <td
                              className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                              colSpan={2}
                            >
                              {selectedOrder.shippingTotal === '0' ||
                              selectedOrder.shippingTotal === '0.00'
                                ? 'Free Shipping'
                                : formatCurrency(
                                    selectedOrder.shippingTotal,
                                    selectedOrder.currency
                                  )}
                            </td>
                          </tr>
                          {Number(selectedOrder.codChargeAmount) > 0 ? (
                            <tr>
                              <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                                COD Charge:
                              </th>
                              <td
                                className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                                colSpan={2}
                              >
                                {formatCurrency(
                                  Number(selectedOrder.codChargeAmount || 0) * 1.18,
                                  selectedOrder.currency
                                )}
                              </td>
                            </tr>
                          ) : null}
                          {Number(selectedOrder.discountTotal) > 0 ? (
                            <tr>
                              <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                                Discount
                                {selectedOrder.coupon ? ` (${selectedOrder.coupon.code})` : ''}:
                              </th>
                              <td
                                className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                                colSpan={2}
                              >
                                -{' '}
                                {formatCurrency(
                                  selectedOrder.taxableDiscountTotal ?? selectedOrder.discountTotal,
                                  selectedOrder.currency
                                )}
                              </td>
                            </tr>
                          ) : null}
                          {/* Only meaningful when the order was actually shown in a
                              non-INR currency. Prices are stored in INR, so an INR order
                              always has a rate of 1 and printing "Exchange Rate: 1" tells
                              the customer nothing. */}
                          {selectedOrder.exchangeRateUsed &&
                          Number(selectedOrder.exchangeRateUsed) !== 1 ? (
                            <tr>
                              <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                                Exchange Rate:
                              </th>
                              <td
                                className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                                colSpan={2}
                              >
                                1 INR = {selectedOrder.exchangeRateUsed} {selectedOrder.currency}
                              </td>
                            </tr>
                          ) : null}
                          <tr>
                            <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold text-[#5f6b7c] uppercase">
                              GST:
                            </th>
                            <td
                              className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem]"
                              colSpan={2}
                            >
                              {formatCurrency(
                                Number(selectedOrder.taxTotal) -
                                  Number(selectedOrder.codChargeAmount || 0) * 0.18,
                                selectedOrder.currency
                              )}
                            </td>
                          </tr>
                          {/* With token money the amount due on delivery is the figure that
                              matters, so Total steps back to a supporting line - matching
                              the cart summary. */}
                          <tr>
                            <th
                              className={`border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] uppercase ${
                                Number(selectedOrder.codTokenAmount) > 0
                                  ? 'font-medium text-[#6b7280]'
                                  : 'font-semibold text-[#2f343d]'
                              }`}
                            >
                              Total:
                            </th>
                            <td
                              className={`border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem] ${
                                Number(selectedOrder.codTokenAmount) > 0
                                  ? 'font-medium text-[#6b7280]'
                                  : 'font-semibold'
                              }`}
                              colSpan={2}
                            >
                              {formatCurrency(selectedOrder.total, selectedOrder.currency)}
                            </td>
                          </tr>
                          {remainingToPay > 0
                            ? [
                                {
                                  label: 'Already paid:',
                                  amount: Number(selectedOrder.total) - remainingToPay,
                                  color: 'text-[#10b981]',
                                },
                                {
                                  label: 'Remaining to pay:',
                                  amount: remainingToPay,
                                  color: 'text-[#dc2626]',
                                },
                              ].map((row) => (
                                <tr key={row.label} className={row.color}>
                                  <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold uppercase">
                                    {row.label}
                                  </th>
                                  <td
                                    className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem] font-semibold"
                                    colSpan={2}
                                  >
                                    {formatCurrency(row.amount, selectedOrder.currency)}
                                  </td>
                                </tr>
                              ))
                            : null}
                          {Number(selectedOrder.codTokenAmount) > 0 ? (
                            <>
                              {/* Unlike the cart, an order knows whether the token has
                                  actually been settled - so say which it is rather than
                                  always claiming it was paid. */}
                              <tr>
                                <th
                                  className={`border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.78rem] font-semibold uppercase ${
                                    codTokenPaid ? 'text-[#10b981]' : 'text-[#dc2626]'
                                  }`}
                                >
                                  {codTokenPaid ? 'Paid Token Amount:' : 'Token amount to pay:'}
                                </th>
                                <td
                                  className={`border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.86rem] font-semibold ${
                                    codTokenPaid ? 'text-[#10b981]' : 'text-[#dc2626]'
                                  }`}
                                  colSpan={2}
                                >
                                  -{' '}
                                  {formatCurrency(
                                    selectedOrder.codTokenAmount || 0,
                                    selectedOrder.currency
                                  )}
                                </td>
                              </tr>
                              {/* Neutral dark, not the error red: this is the normal
                                  amount due to the courier, not a warning. */}
                              <tr>
                                <th className="border-t border-[#c9c9c9] px-3 py-2 text-left text-[0.8rem] font-bold text-[#2f343d] uppercase">
                                  Total COD Payable Amount:
                                </th>
                                <td
                                  className="border-t border-[#c9c9c9] px-3 py-2 text-right text-[0.9rem] font-bold text-[#2f343d]"
                                  colSpan={2}
                                >
                                  {formatCurrency(
                                    Number(selectedOrder.total) -
                                      Number(selectedOrder.codTokenAmount || 0),
                                    selectedOrder.currency
                                  )}
                                </td>
                              </tr>
                            </>
                          ) : null}
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>

                {selectedOrder.customerNote ? (
                  <div className="rounded-[10px] border border-[#e6edf4] bg-white p-3">
                    <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                      Customer Note
                    </p>
                    <p className="mt-1 text-[0.86rem] leading-6 text-[#2f343d]">
                      {selectedOrder.customerNote}
                    </p>
                  </div>
                ) : null}

                <div className="rounded-[10px] border border-[#e6edf4] bg-white p-3">
                  <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                    Payment Transactions
                  </p>
                  {transactionsQuery.isLoading ? (
                    <div className="mt-2 flex items-center text-[0.85rem] text-[#657084]">
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Loading payment timeline...
                    </div>
                  ) : transactionsError ? (
                    <p className="mt-2 text-[0.85rem] text-[#b42318]">{transactionsError}</p>
                  ) : transactionsQuery.data?.length ? (
                    <div className="mt-2 space-y-2">
                      {transactionsQuery.data.map((transaction) => {
                        const isManual = transaction.gateway.startsWith(MANUAL_GATEWAY_PREFIX);
                        return (
                          <div
                            key={transaction.id}
                            className="rounded-[10px] border border-[#edf1f7] px-3 py-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-[0.86rem] font-semibold text-[#303642]">
                                  {transaction.type === 'cod_token'
                                    ? 'Cash on Delivery token'
                                    : formatPaymentMethod(
                                        isManual
                                          ? transaction.gateway.slice(MANUAL_GATEWAY_PREFIX.length)
                                          : transaction.gateway
                                      )}{' '}
                                  | {isManual ? 'Received' : formatStatus(transaction.status)}
                                </p>
                                <p className="mt-1 text-[0.8rem] text-[#7e8795]">
                                  {formatDate(transaction.createdAt)} | {transaction.currency}
                                </p>
                              </div>
                              <p className="text-[0.86rem] font-semibold text-[#2f343d]">
                                {formatCurrency(transaction.amount, transaction.currency)}
                              </p>
                            </div>
                            {isManual ? (
                              transaction.gatewayOrderId ? (
                                <p className="mt-2 text-[0.78rem] break-all text-[#5f6b7c]">
                                  Reference: {transaction.gatewayOrderId}
                                </p>
                              ) : null
                            ) : (
                              <div className="mt-2 space-y-1 text-[0.78rem] text-[#5f6b7c]">
                                <p>Transaction ID: {transaction.id}</p>
                                <p>Gateway Order ID: {transaction.gatewayOrderId || '-'}</p>
                                <p>Gateway Payment ID: {transaction.gatewayPaymentId || '-'}</p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="mt-2 text-[0.85rem] text-[#5f6b7c]">
                      {selectedOrder.paymentMethod === 'cod'
                        ? 'No online payment on this order.'
                        : 'No payment received for this order yet.'}
                    </p>
                  )}
                </div>

                <div className="rounded-[10px] border border-[#e6edf4] bg-white p-3">
                  <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                    Order Items
                  </p>
                  <div className="mt-3 overflow-hidden rounded-[10px] border border-[#c9c9c9]">
                    <table className="w-full border-collapse text-left">
                      <thead className="bg-[#f8fafc]">
                        <tr className="text-[0.74rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                          <th className="border-b border-[#c9c9c9] px-3 py-2">Item</th>
                          <th className="border-b border-[#c9c9c9] px-3 py-2">Qty</th>
                          <th className="border-b border-[#c9c9c9] px-3 py-2">Unit Price</th>
                          <th className="border-b border-[#c9c9c9] px-3 py-2">GST</th>
                          <th className="px-3 py-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {selectedOrder.items.map((item) => {
                          // Pre-discount basis, matching the Subtotal row above and the
                          // invoice PDF: item.subtotal is unitPrice x qty, item.total is
                          // net of the order discount. Extracting GST from item.total
                          // while showing unitPrice made the row stop adding up, because
                          // the line's share of the discount sat only in the tax.
                          const gstRate = Number.parseFloat(item.gstRate?.toString() ?? '0');
                          const grossTotal = Number.parseFloat(
                            item.subtotal?.toString() ?? item.total?.toString() ?? '0'
                          );
                          const itemTaxAmount = (grossTotal * gstRate) / (100 + gstRate);
                          const unitPriceExclGst =
                            item.quantity > 0
                              ? (grossTotal - itemTaxAmount) / item.quantity
                              : grossTotal - itemTaxAmount;

                          return (
                            <tr key={item.id} className="align-top">
                              <td className="border-t border-[#c9c9c9] px-3 py-3">
                                <div className="flex min-w-0 items-start gap-3">
                                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-sm border border-[#c9c9c9] bg-white">
                                    <img
                                      src={
                                        item.product?.primaryImage?.url || productPlaceholderImage
                                      }
                                      alt={item.name}
                                      className="h-full w-full object-contain p-0.5"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[0.84rem] leading-[1.3] font-semibold text-[#303642]">
                                      {item.name}
                                    </p>
                                    {item.variation ? (
                                      <p className="mt-1 text-[0.75rem] text-[#64748b]">
                                        {getVariationLabel(item.variation)}
                                      </p>
                                    ) : null}
                                    {item.sku ? (
                                      <p className="mt-0.5 text-[0.75rem] text-[#7e8795]">
                                        SKU: {item.sku}
                                      </p>
                                    ) : null}
                                  </div>
                                </div>
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-[0.86rem] text-[#2f343d]">
                                {item.quantity}
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-[0.86rem] text-[#2f343d]">
                                {formatCurrency(unitPriceExclGst, selectedOrder.currency)}
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-[0.86rem] text-[#2f343d]">
                                <div className="space-y-0.5">
                                  <p>GST {formatTaxSlab(item.gstRate)}</p>
                                  <p className="text-[0.78rem] text-[#7e8795]">
                                    ({formatCurrency(itemTaxAmount, selectedOrder.currency)})
                                  </p>
                                </div>
                              </td>
                              <td className="border-t border-[#c9c9c9] px-3 py-3 text-right text-[0.86rem] font-semibold text-[#2f343d]">
                                {formatCurrency(grossTotal, selectedOrder.currency)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {selectedOrder.status !== 'pending' ? (
                  <div className="rounded-[10px] border border-[#e6edf4] bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                          Order Requests
                        </p>
                        <p className="mt-1 text-[0.82rem] text-[#5f6b7c]">
                          Submit modify or replace requests for this order.
                        </p>
                      </div>
                      {isOrderActionRequestable(selectedOrder.status) ? (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => openActionRequestDraft(selectedOrder, 'modify')}
                          >
                            <SquarePen size={14} />
                            Request Modify
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => openActionRequestDraft(selectedOrder, 'replace')}
                          >
                            <Repeat size={14} />
                            Request Replace
                          </Button>
                        </div>
                      ) : null}
                    </div>

                    {selectedOrderActionRequests.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {selectedOrderActionRequests.map((request) => (
                          <div
                            key={request.id}
                            className="rounded-[10px] border border-[#edf1f7] px-3 py-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="text-[0.84rem] font-semibold text-[#303642]">
                                  {formatStatus(request.actionType)} request
                                </p>
                                <p className="mt-1 text-[0.78rem] text-[#7e8795]">
                                  Submitted {formatDate(request.createdAt)}
                                </p>
                              </div>
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getActionRequestStatusClasses(request.status)}`}
                              >
                                {formatStatus(request.status)}
                              </span>
                            </div>
                            {request.reason ? (
                              <p className="mt-2 text-[0.82rem] text-[#5f6b7c]">{request.reason}</p>
                            ) : null}
                            {request.adminNote ? (
                              <p className="mt-2 text-[0.8rem] text-[#24548b]">
                                Admin note: {request.adminNote}
                              </p>
                            ) : null}
                            {request.items && request.items.length > 0 ? (
                              <div className="mt-4 space-y-3 border-t border-[#edf1f7] pt-3">
                                {request.items.map((item) => {
                                  const originalOrderLine = selectedOrder?.items?.find(
                                    (line) =>
                                      line.productId === item.productId &&
                                      (item.variationId === null ||
                                        line.variationId === item.variationId)
                                  );
                                  const oldImageUrl =
                                    item.imageUrl ||
                                    originalOrderLine?.product?.primaryImage?.url ||
                                    productPlaceholderImage;
                                  const newImageUrl = item.newImageUrl || productPlaceholderImage;
                                  const originalUnitPrice = originalOrderLine?.unitPrice ?? null;

                                  return (
                                    <div
                                      key={item.id}
                                      className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3"
                                    >
                                      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center">
                                        <div className="rounded-lg border border-[#dbe5f1] bg-white p-3">
                                          <div className="mt-2 flex min-w-0 items-center gap-3">
                                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-[#cbd5e1] bg-white">
                                              <img
                                                src={oldImageUrl}
                                                alt={item.name}
                                                className="h-full w-full object-contain p-1"
                                              />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <p className="truncate text-[0.82rem] font-semibold text-[#334155]">
                                                {item.name}
                                              </p>
                                              {originalOrderLine?.variation ? (
                                                <p className="mt-0.5 text-[0.72rem] text-[#64748b]">
                                                  {getVariationLabel(originalOrderLine.variation)}
                                                </p>
                                              ) : null}
                                              {originalUnitPrice ? (
                                                <p className="mt-1 text-[0.75rem] font-medium text-[#0f172a]">
                                                  {formatCurrency(
                                                    originalUnitPrice,
                                                    selectedOrder?.currency
                                                  )}
                                                </p>
                                              ) : null}
                                              <p className="mt-1 text-[0.75rem] text-[#64748b]">
                                                {formatQuantityChange(
                                                  item.oldQuantity,
                                                  request.actionType === 'modify'
                                                    ? item.newQuantity
                                                    : item.oldQuantity
                                                )}
                                              </p>
                                              {item.productId ? (
                                                <p className="mt-1 text-[0.72rem] text-[#94a3b8]">
                                                  Product ID: #{item.productId}
                                                </p>
                                              ) : null}
                                            </div>
                                          </div>
                                        </div>

                                        {request.actionType === 'replace' ? (
                                          <div className="flex items-center justify-center">
                                            <div className="rounded-full border border-[#cbd5e1] bg-white p-2 text-[#64748b]">
                                              <Repeat size={16} className="rotate-90 lg:rotate-0" />
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="flex items-center justify-center">
                                            <div className="rounded-full border border-[#cbd5e1] bg-white p-2 text-[#64748b]">
                                              <Repeat size={16} className="rotate-90 lg:rotate-0" />
                                            </div>
                                          </div>
                                        )}

                                        {request.actionType === 'replace' ? (
                                          <div className="rounded-lg border border-[#c7d2fe] bg-[#eff6ff] p-3">
                                            <div className="mt-2 flex min-w-0 items-center gap-3">
                                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded border border-[#a5b4fc] bg-white">
                                                <img
                                                  src={newImageUrl}
                                                  alt={
                                                    item.newProductName ||
                                                    `Replacement item ${item.newProductId ?? ''}`.trim()
                                                  }
                                                  className="h-full w-full object-contain p-1"
                                                />
                                              </div>
                                              <div className="min-w-0 flex-1">
                                                <p className="truncate text-[0.82rem] font-semibold text-[#1e40af]">
                                                  {item.newProductName ||
                                                    (item.newProductId
                                                      ? `Product ID #${item.newProductId}`
                                                      : 'Replacement product not specified')}
                                                </p>
                                                {item.newProductPrice ? (
                                                  <p className="mt-1 text-[0.75rem] font-medium text-[#1d4ed8]">
                                                    {formatCurrency(
                                                      item.newProductPrice,
                                                      selectedOrder?.currency
                                                    )}
                                                  </p>
                                                ) : null}
                                                <p className="mt-1 text-[0.75rem] text-[#3b82f6]">
                                                  Qty {item.newQuantity}
                                                </p>
                                                {item.newProductId ? (
                                                  <p className="mt-1 text-[0.72rem] text-[#60a5fa]">
                                                    Product ID: #{item.newProductId}
                                                  </p>
                                                ) : null}
                                              </div>
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="rounded-lg border border-[#d7e5f5] bg-[#f5f9ff] p-3">
                                            <p className="text-[0.7rem] font-semibold tracking-[0.08em] text-[#24548b] uppercase">
                                              Modified Quantity
                                            </p>
                                            <p className="mt-2 text-[0.92rem] font-semibold text-[#0f172a]">
                                              {item.oldQuantity} {'->'} {item.newQuantity}
                                            </p>
                                          </div>
                                        )}
                                      </div>

                                      {item.note ? (
                                        <p className="mt-3 rounded-md border border-[#dbe5f1] bg-white px-3 py-2 text-[0.78rem] text-[#5f6b7c]">
                                          Note: {item.note}
                                        </p>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-[0.84rem] text-[#5f6b7c]">
                        No requests submitted for this order yet.
                      </p>
                    )}

                    {activeRequestDraft ? (
                      <div className="mt-4 rounded-[10px] border border-[#d7e5f5] bg-[#f8fbff] p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[0.9rem] font-semibold text-[#24548b]">
                              {activeRequestDraft.actionType === 'modify'
                                ? 'Submit Modify Request'
                                : 'Submit Replace Request'}
                            </p>
                            <p className="mt-1 text-[0.8rem] text-[#5f6b7c]">
                              {activeRequestDraft.actionType === 'modify'
                                ? 'Change quantities or add item notes before submitting.'
                                : 'Select items and describe the replacement you want.'}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => setRequestDraft(null)}
                          >
                            Close Form
                          </Button>
                        </div>

                        <div className="mt-4">
                          <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                            Reason (Optional)
                          </label>
                          <textarea
                            value={activeRequestDraft.reason}
                            onChange={(event) => updateRequestReason(event.target.value)}
                            className="min-h-[90px] w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                            placeholder="Describe the change you want..."
                          />
                        </div>

                        <div className="mt-4 space-y-3">
                          {activeRequestDraft.items.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-[10px] border border-[#dbe5f1] bg-white p-4"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="flex min-w-0 flex-1 items-center gap-4">
                                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                                    <img
                                      src={item.imageUrl || productPlaceholderImage}
                                      alt={item.name}
                                      className="h-full w-full object-contain p-1"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[0.88rem] font-semibold text-[#303642]">
                                      {item.name}
                                    </p>
                                    {item.variation ? (
                                      <p className="mt-0.5 text-[0.78rem] text-[#64748b]">
                                        {getVariationLabel(item.variation)}
                                      </p>
                                    ) : null}
                                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[0.8rem] text-[#64748b]">
                                      <p>
                                        Qty:{' '}
                                        <span className="font-semibold text-[#334155]">
                                          {item.oldQuantity}
                                        </span>
                                      </p>
                                      <p>&bull;</p>
                                      <p>
                                        Price:{' '}
                                        <span className="font-semibold text-[#334155]">
                                          {new Intl.NumberFormat('en-IN', {
                                            style: 'currency',
                                            currency: 'INR',
                                            minimumFractionDigits: 0,
                                          }).format(Number(item.unitPrice))}
                                        </span>
                                      </p>
                                      {item.sku && (
                                        <>
                                          <p>&bull;</p>
                                          <p>SKU: {item.sku}</p>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                {activeRequestDraft.actionType === 'replace' ? (
                                  <label className="inline-flex items-center gap-2 text-[0.82rem] text-[#324a6f]">
                                    <input
                                      type="checkbox"
                                      checked={item.selected}
                                      onChange={(event) =>
                                        updateRequestItem(item.id, (current) => ({
                                          ...current,
                                          selected: event.target.checked,
                                        }))
                                      }
                                      className="h-4 w-4 rounded border-[#b8c5da] text-[#1e68ab] focus:ring-[#1e68ab]"
                                    />
                                    Replace this item
                                  </label>
                                ) : null}
                              </div>

                              {activeRequestDraft.actionType === 'modify' ? (
                                <div className="mt-3 grid gap-3 md:grid-cols-[140px_minmax(0,1fr)]">
                                  <div>
                                    <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                                      New Quantity
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={item.newQuantity}
                                      onChange={(event) =>
                                        updateRequestItem(item.id, (current) => ({
                                          ...current,
                                          newQuantity: Math.max(
                                            0,
                                            Number.parseInt(event.target.value || '0', 10) || 0
                                          ),
                                        }))
                                      }
                                      className="w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                                      Item Note (Optional)
                                    </label>
                                    <input
                                      type="text"
                                      value={item.note}
                                      onChange={(event) =>
                                        updateRequestItem(item.id, (current) => ({
                                          ...current,
                                          note: event.target.value,
                                        }))
                                      }
                                      className="w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                                      placeholder="Explain the change for this item"
                                    />
                                  </div>
                                </div>
                              ) : item.selected ? (
                                <div className="mt-3 grid min-w-0 gap-3">
                                  {item.replacementProductId ? (
                                    <div className="w-full min-w-0 rounded-xl border border-[#24548b] bg-[#f4f9ff] p-4 shadow-sm">
                                      <div className="mb-3 flex items-center justify-between">
                                        <p className="text-[0.84rem] font-semibold text-[#24548b]">
                                          Selected Replacement
                                        </p>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="xs"
                                          className="h-7 bg-white px-3 text-xs"
                                          onClick={() =>
                                            updateRequestItem(item.id, (current) => ({
                                              ...current,
                                              replacementProductId: null,
                                              replacementProductName: '',
                                              replacementProductImageUrl: undefined,
                                              replacementProductPrice: undefined,
                                              replacementSearchTerm: '',
                                            }))
                                          }
                                        >
                                          Change
                                        </Button>
                                      </div>
                                      <div className="flex w-full min-w-0 items-center gap-3 rounded-lg border border-[#d7e5f5] bg-white p-3">
                                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-[#e2e8f0] bg-[#f8fafc]">
                                          <img
                                            src={
                                              item.replacementProductImageUrl ||
                                              productPlaceholderImage
                                            }
                                            alt={item.replacementProductName}
                                            className="h-full w-full object-contain p-0.5"
                                          />
                                        </div>
                                        <div className="flex min-w-0 flex-1 flex-col">
                                          <p className="truncate text-sm font-semibold text-[#1e293b]">
                                            {item.replacementProductName}
                                          </p>
                                          <p className="mt-0.5 truncate text-xs font-medium text-[#64748b]">
                                            ID: #{item.replacementProductId}
                                          </p>
                                        </div>
                                        {item.replacementProductPrice && (
                                          <div className="shrink-0 text-right">
                                            <p className="text-[15px] font-bold text-[#0f172a]">
                                              {new Intl.NumberFormat('en-IN', {
                                                style: 'currency',
                                                currency: 'INR',
                                                minimumFractionDigits: 0,
                                              }).format(Number(item.replacementProductPrice))}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <div>
                                        <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                                          Search Replacement Product
                                        </label>
                                        <input
                                          type="text"
                                          value={item.replacementSearchTerm}
                                          onChange={(event) =>
                                            updateRequestItem(item.id, (current) => ({
                                              ...current,
                                              replacementSearchTerm: event.target.value,
                                              replacementProductId: null,
                                              replacementProductName: '',
                                            }))
                                          }
                                          className="w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                                          placeholder="Type product name to search"
                                        />
                                      </div>
                                      <ReplacementProductPicker
                                        item={item}
                                        onSelectProduct={(product) =>
                                          updateRequestItem(item.id, (current) => ({
                                            ...current,
                                            replacementProductId: product.id,
                                            replacementProductName: product.name,
                                            replacementSearchTerm: product.name,
                                            replacementProductImageUrl:
                                              product.primaryImage?.url || productPlaceholderImage,
                                            replacementProductPrice:
                                              product.salePrice || product.price
                                                ? String(product.salePrice || product.price)
                                                : undefined,
                                          }))
                                        }
                                      />
                                    </>
                                  )}
                                  <div>
                                    <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                                      Replacement Quantity
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      value={item.newQuantity}
                                      onChange={(event) =>
                                        updateRequestItem(item.id, (current) => ({
                                          ...current,
                                          newQuantity: Math.max(
                                            1,
                                            Number.parseInt(event.target.value || '1', 10) || 1
                                          ),
                                        }))
                                      }
                                      className="w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1.5 block text-[0.78rem] font-semibold text-[#223654]">
                                      Item Note (Optional)
                                    </label>
                                    <input
                                      type="text"
                                      value={item.note}
                                      onChange={(event) =>
                                        updateRequestItem(item.id, (current) => ({
                                          ...current,
                                          note: event.target.value,
                                        }))
                                      }
                                      className="w-full rounded-md border border-[#d7dfed] bg-white px-3 py-2 text-sm text-[#324a6f] outline-none focus:border-[#2a66a0]"
                                      placeholder="Add a note about the replacement"
                                    />
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>

                        <div className="mt-4 flex flex-wrap justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setRequestDraft(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              void handleSubmitActionRequest();
                            }}
                            disabled={createOrderActionRequestMutation.isPending}
                          >
                            {createOrderActionRequestMutation.isPending
                              ? 'Submitting...'
                              : 'Submit Request'}
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-[10px] border border-[#e6edf4] bg-white p-3 text-[0.88rem] text-[#5f6b7c]">
                Select an order to view details.
              </div>
            )}
          </div>

          {selectedOrder ? (
            <div className="flex flex-wrap justify-end gap-2 border-t border-[#edf1f7] px-5 py-4">
              {selectedOrder && isOrderCancellable(selectedOrder.status) ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void handleCancelOrder(selectedOrder.id, selectedOrder.orderNumber);
                  }}
                  disabled={
                    cancelOrderMutation.isPending &&
                    cancelOrderMutation.variables === selectedOrder.id
                  }
                >
                  <XCircle size={15} />
                  {cancelOrderMutation.isPending &&
                  cancelOrderMutation.variables === selectedOrder.id
                    ? 'Submitting...'
                    : selectedOrder.paymentMethod !== 'cod' &&
                        selectedOrder.paymentMethod !== 'bacs'
                      ? 'Cancel and Refund Order'
                      : 'Cancel Order'}
                </Button>
              ) : null}
            </div>
          ) : null}
        </section>
      )}
    </PanelShell>
  );
};

export default OrdersPanel;
