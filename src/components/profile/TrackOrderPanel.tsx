import React from 'react';

import { ExternalLink, Loader2, RefreshCw, Truck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { handleApiError } from '@/helpers/error.helpers';
import { useMyOrderTrackingQuery } from '@/hooks/useOrders.hooks';
import type { OrderStatus, OrderSummary } from '@/types/order.types';

import ParcelPhotos from './ParcelPhotos';
import { NoticeBanner, PanelShell } from './ProfileFormControls';

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const formatStatus = (status: string): string =>
  status
    .replace(/_/g, ' ')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const formatDate = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return DATE_FORMATTER.format(parsed);
};

const formatDateTime = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return DATE_TIME_FORMATTER.format(parsed);
};

const ORDER_STATUS_FILTER_OPTIONS: Array<{ value: OrderStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'returned', label: 'Returned' },
  { value: 'failed', label: 'Failed' },
];

const getStatusClasses = (status: string): string => {
  if (status === 'completed' || status === 'delivered') {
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
  if (status === 'processing' || status === 'shipped' || status === 'on_hold') {
    return 'border-[#d7e5f5] bg-[#f5f9ff] text-[#24548b]';
  }
  return 'border-[#e4e8f1] bg-[#f8fafc] text-[#5f6b7c]';
};

interface TrackOrderPanelProps {
  orders: OrderSummary[];
  currentPage: number;
  selectedStatus: OrderStatus | 'all';
  totalPages: number;
  totalResults: number;
  isLoading: boolean;
  errorMessage: string | null;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  onStatusChange: (status: OrderStatus | 'all') => void;
}

const TrackOrderPanel: React.FC<TrackOrderPanelProps> = ({
  orders,
  currentPage,
  selectedStatus,
  totalPages,
  totalResults,
  isLoading,
  errorMessage,
  onPageChange,
  onRefresh,
  onStatusChange,
}) => {
  const [selectedOrderId, setSelectedOrderId] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (orders.length === 0) {
      setSelectedOrderId(null);
      return;
    }

    setSelectedOrderId((currentOrderId) => {
      if (currentOrderId && orders.some((order) => order.id === currentOrderId)) {
        return currentOrderId;
      }

      return orders[0].id;
    });
  }, [orders]);

  const trackingQuery = useMyOrderTrackingQuery(
    selectedOrderId ?? undefined,
    Boolean(selectedOrderId)
  );
  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;
  const tracking = trackingQuery.data;
  const trackingError = trackingQuery.error ? handleApiError(trackingQuery.error).message : null;

  return (
    <PanelShell title="Track Order">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.9rem] text-[#7e8795]">
              {totalResults === 1
                ? '1 order available for tracking'
                : `${totalResults} orders available for tracking`}
            </p>
            <p className="mt-1 text-[0.82rem] text-[#98a1ad]">
              Page {currentPage} of {Math.max(totalPages, 1)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={selectedStatus}
              onValueChange={(value) => onStatusChange(value as OrderStatus | 'all')}
            >
              <SelectTrigger className="min-w-[180px]">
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onRefresh();
                if (selectedOrderId) {
                  void trackingQuery.refetch();
                }
              }}
            >
              <RefreshCw size={14} />
              Refresh
            </Button>
          </div>
        </div>

        {errorMessage ? <NoticeBanner tone="error" message={errorMessage} /> : null}

        {isLoading ? (
          <div className="flex min-h-[160px] items-center justify-center rounded-[12px] border border-[#e6edf4] bg-white text-[#657084]">
            <Loader2 size={18} className="mr-2 animate-spin" />
            Loading orders...
          </div>
        ) : orders.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
            <div className="space-y-3">
              {orders.map((order) => {
                const isSelected = order.id === selectedOrderId;

                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`w-full rounded-[12px] border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#1f5f9f] bg-[#f5f9ff] shadow-sm'
                        : 'border-[#e6edf4] bg-white hover:border-[#c9d6e5]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[0.95rem] font-semibold text-[#303642]">
                          {order.orderNumber}
                        </h3>
                        <p className="mt-1 text-[0.82rem] text-[#7e8795]">
                          Ordered on {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(order.status)}`}
                      >
                        {formatStatus(order.status)}
                      </span>
                    </div>
                  </button>
                );
              })}

              {totalPages > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#e6edf4] bg-white px-4 py-3">
                  <p className="text-[0.88rem] text-[#5f6b7c]">
                    Page {currentPage} of {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={currentPage <= 1}
                      onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={currentPage >= totalPages}
                      onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-4 rounded-[12px] border border-[#e6edf4] bg-white p-4">
              {selectedOrder ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#edf1f7] pb-4">
                    <div>
                      <h2 className="text-[1.05rem] font-semibold text-[#2f343d]">
                        {selectedOrder.orderNumber}
                      </h2>
                      <p className="mt-1 text-[0.86rem] text-[#7e8795]">
                        {selectedOrder.itemCount} item{selectedOrder.itemCount === 1 ? '' : 's'} |{' '}
                        {formatDate(selectedOrder.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(selectedOrder.status)}`}
                    >
                      {formatStatus(selectedOrder.status)}
                    </span>
                  </div>

                  {trackingQuery.isLoading ? (
                    <div className="flex min-h-[180px] items-center justify-center text-[#657084]">
                      <Loader2 size={18} className="mr-2 animate-spin" />
                      Loading tracking details...
                    </div>
                  ) : trackingError ? (
                    <NoticeBanner tone="error" message={trackingError} />
                  ) : tracking ? (
                    <>
                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
                          <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                            Shipment Status
                          </p>
                          <p className="mt-1 text-[0.95rem] font-semibold text-[#2f343d]">
                            {formatStatus(tracking.status)}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
                          <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                            Carrier
                          </p>
                          <p className="mt-1 text-[0.95rem] font-semibold text-[#2f343d]">
                            {/* 'other' is a parcel booked outside the integrations; buyers see the courier. */}
                            {tracking.courierName ||
                              (tracking.carrier === 'other'
                                ? 'Courier partner'
                                : formatStatus(tracking.carrier))}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
                          <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                            Tracking Number
                          </p>
                          <p className="mt-1 text-[0.9rem] break-all text-[#2f343d]">
                            {tracking.awb}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
                          <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
                            Estimated Delivery
                          </p>
                          <p className="mt-1 text-[0.9rem] text-[#2f343d]">
                            {tracking.estimatedDelivery
                              ? formatDate(tracking.estimatedDelivery)
                              : 'Not available yet'}
                          </p>
                        </div>
                      </div>

                      <ParcelPhotos files={tracking.parcelFiles} />

                      {tracking.trackingUrl ? (
                        <a
                          href={tracking.trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-[10px] border border-[#d7e5f5] bg-[#f5f9ff] px-3 py-2 text-sm font-semibold text-[#24548b] transition hover:border-[#bfd4ec] hover:bg-[#ecf5ff]"
                        >
                          Open carrier tracking
                          <ExternalLink size={14} />
                        </a>
                      ) : null}

                      <div>
                        <div className="mb-3 flex items-center gap-2">
                          <Truck size={16} className="text-[#24548b]" />
                          <h3 className="text-[0.95rem] font-semibold text-[#303642]">
                            Tracking Timeline
                          </h3>
                        </div>

                        {tracking.checkpoints.length > 0 ? (
                          <div className="space-y-3">
                            {tracking.checkpoints.map((checkpoint, index) => (
                              <div key={`${checkpoint.timestamp}-${index}`} className="flex gap-3">
                                <div className="flex flex-col items-center">
                                  <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#1f5f9f]" />
                                  {index < tracking.checkpoints.length - 1 ? (
                                    <span className="mt-1 h-full w-px bg-[#d7e5f5]" />
                                  ) : null}
                                </div>
                                <div className="rounded-[10px] border border-[#edf1f7] bg-[#f8fafc] px-3 py-2">
                                  <p className="text-[0.88rem] font-semibold text-[#303642]">
                                    {checkpoint.description}
                                  </p>
                                  <p className="mt-1 text-[0.8rem] text-[#7e8795]">
                                    {checkpoint.location ? `${checkpoint.location} | ` : ''}
                                    {formatDateTime(checkpoint.timestamp)}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-5 text-[0.88rem] text-[#5f6b7c]">
                            Tracking checkpoints will appear here as the carrier updates the
                            shipment.
                          </p>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-5 text-[0.88rem] text-[#5f6b7c]">
                      Select an order to view tracking updates.
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-5 text-[0.88rem] text-[#5f6b7c]">
                  Select an order to view tracking updates.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-8 text-center">
            <h3 className="text-[1rem] font-semibold text-[#2f343d]">No orders to track</h3>
            <p className="mt-1 text-[0.9rem] text-[#7e8795]">
              Tracking information will appear here after you place an order.
            </p>
          </div>
        )}
      </section>
    </PanelShell>
  );
};

export default TrackOrderPanel;
