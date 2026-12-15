import React from 'react';

import { Check, Copy, ExternalLink, Loader2, PackageX, RefreshCw } from 'lucide-react';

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
import { cn } from '@/lib/utils';
import type { OrderSummary } from '@/types/order.types';

import ParcelPhotos from './ParcelPhotos';
import { NoticeBanner, PanelShell } from './ProfileFormControls';

const DATE = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const TIME = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

const safeDate = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};
const formatDate = (value: string) => {
  const d = safeDate(value);
  return d ? DATE.format(d) : value;
};

/** "on_hold" -> "On hold" (sentence case). */
const formatStatus = (status: string) => {
  const text = status.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Orders that have left the warehouse have a shipment to track.
const SHIPPED = ['shipped', 'delivered', 'completed', 'returned'];
const CLOSED = ['cancelled', 'failed', 'refunded'];

const STEPS = ['Placed', 'Processing', 'Shipped', 'Delivered'] as const;
const stepIndex = (status: string) => {
  if (status === 'delivered' || status === 'completed') return 3;
  if (status === 'shipped' || status === 'returned') return 2;
  if (status === 'processing' || status === 'on_hold') return 1;
  return 0;
};

const statusTone = (status: string) => {
  if (status === 'delivered' || status === 'completed') return 'text-[#15803d]';
  if (CLOSED.includes(status) || status === 'returned') return 'text-[#b42318]';
  return 'text-[#24548b]';
};

/** Default pick: the newest order that is on its way, else the newest order. */
const pickDefault = (orders: OrderSummary[]) =>
  (orders.find((o) => o.status === 'shipped') ?? orders[0])?.id ?? null;

interface TrackOrderPanelProps {
  orders: OrderSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  onRefresh: () => void;
}

const TrackOrderPanel: React.FC<TrackOrderPanelProps> = ({
  orders,
  isLoading,
  errorMessage,
  onRefresh,
}) => {
  const [selectedOrderId, setSelectedOrderId] = React.useState<number | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setSelectedOrderId((current) =>
      current && orders.some((o) => o.id === current) ? current : pickDefault(orders)
    );
  }, [orders]);

  const order = orders.find((o) => o.id === selectedOrderId) ?? null;
  const hasShipment = Boolean(order && SHIPPED.includes(order.status));
  const trackingQuery = useMyOrderTrackingQuery(order?.id, hasShipment);
  const tracking = hasShipment ? trackingQuery.data : undefined;
  const trackingError =
    hasShipment && trackingQuery.error ? handleApiError(trackingQuery.error).message : null;

  const copyAwb = async (awb: string) => {
    try {
      await navigator.clipboard.writeText(awb);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked - the number is on screen to select.
    }
  };

  const refresh = () => {
    onRefresh();
    if (hasShipment) void trackingQuery.refetch();
  };

  const current = order ? stepIndex(order.status) : 0;
  const isClosed = Boolean(order && CLOSED.includes(order.status));
  // Newest checkpoint first, so the latest update is what the customer reads.
  const checkpoints = tracking ? [...tracking.checkpoints].reverse() : [];

  return (
    <PanelShell title="Track Order">
      <section className="space-y-5">
        {errorMessage ? <NoticeBanner tone="error" message={errorMessage} /> : null}

        {isLoading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading orders">
            <div className="h-12 animate-pulse rounded-[10px] bg-[#eef2f7]" />
            <div className="h-28 animate-pulse rounded-[12px] bg-[#f3f6fa]" />
            <div className="h-40 animate-pulse rounded-[12px] bg-[#f3f6fa]" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center rounded-[12px] border border-dashed border-[#d7e5f5] bg-white px-4 py-10 text-center">
            <PackageX size={28} className="text-[#9aa8ba]" />
            <h3 className="mt-3 text-[1rem] font-semibold text-[#2f343d]">No orders to track</h3>
            <p className="mt-1 max-w-sm text-[0.9rem] text-[#7e8795]">
              Once you place an order, its delivery progress shows up here.
            </p>
          </div>
        ) : (
          <>
            {/* Order picker */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1">
                <span className="mb-1.5 block text-[0.85rem] font-medium text-[#5f6b7c]">
                  Choose an order
                </span>
                <Select
                  value={selectedOrderId ? String(selectedOrderId) : undefined}
                  onValueChange={(value) => setSelectedOrderId(Number(value))}
                >
                  <SelectTrigger className="h-12 w-full bg-white text-left">
                    <SelectValue placeholder="Select an order" />
                  </SelectTrigger>
                  <SelectContent className="max-h-80">
                    {orders.map((o) => (
                      <SelectItem key={o.id} value={String(o.id)}>
                        <span className="font-semibold text-[#2f343d]">{o.orderNumber}</span>
                        <span className="text-[#7e8795]"> · {formatDate(o.createdAt)} · </span>
                        <span className={cn('font-medium', statusTone(o.status))}>
                          {formatStatus(o.status)}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <Button type="button" variant="outline" className="h-12" onClick={refresh}>
                <RefreshCw
                  size={15}
                  className={cn(trackingQuery.isFetching && hasShipment && 'animate-spin')}
                />
                Refresh
              </Button>
            </div>

            {order ? (
              <article className="overflow-hidden rounded-[14px] border border-[#e3e9f1] bg-white">
                {/* Summary + progress */}
                <header className="px-5 pt-5 pb-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h2 className="text-[1.15rem] font-semibold tracking-tight text-[#1f2a3a]">
                      {order.orderNumber}
                    </h2>
                    <p className={cn('text-[0.92rem] font-semibold', statusTone(order.status))}>
                      {formatStatus(order.status)}
                    </p>
                  </div>
                  <p className="mt-1 text-[0.88rem] text-[#7e8795]">
                    Placed {formatDate(order.createdAt)} · {order.itemCount}{' '}
                    {order.itemCount === 1 ? 'item' : 'items'}
                  </p>

                  {isClosed ? (
                    <p className="mt-5 rounded-[10px] bg-[#fff5f5] px-4 py-3 text-[0.9rem] text-[#b42318]">
                      This order was {formatStatus(order.status).toLowerCase()}, so there is nothing
                      to track.
                    </p>
                  ) : (
                    <ol className="mt-6 grid grid-cols-4" aria-label="Order progress">
                      {STEPS.map((label, i) => {
                        const done = i <= current;
                        return (
                          <li
                            key={label}
                            className="relative flex flex-col items-center text-center"
                          >
                            {i > 0 ? (
                              <span
                                aria-hidden
                                className={cn(
                                  'absolute top-3 right-1/2 h-0.5 w-full -translate-y-1/2',
                                  i <= current ? 'bg-[#1f5f9f]' : 'bg-[#e3e9f1]'
                                )}
                              />
                            ) : null}
                            <span
                              className={cn(
                                'relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors',
                                done
                                  ? 'border-[#1f5f9f] bg-[#1f5f9f] text-white'
                                  : 'border-[#d3dce8] bg-white'
                              )}
                            >
                              {done ? <Check size={13} strokeWidth={3} /> : null}
                            </span>
                            <span
                              className={cn(
                                'mt-2 text-[0.78rem] sm:text-[0.85rem]',
                                i === current
                                  ? 'font-semibold text-[#1f2a3a]'
                                  : done
                                    ? 'text-[#5f6b7c]'
                                    : 'text-[#9aa8ba]'
                              )}
                              aria-current={i === current ? 'step' : undefined}
                            >
                              {label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </header>

                {/* Shipment */}
                {isClosed ? null : !hasShipment ? (
                  <p className="border-t border-[#edf1f7] bg-[#f8fafc] px-5 py-4 text-[0.9rem] text-[#5f6b7c]">
                    {order.status === 'pending'
                      ? 'We are waiting for payment on this order. Tracking starts once it ships.'
                      : 'Your order is being prepared. The courier and tracking number appear here as soon as it ships.'}
                  </p>
                ) : trackingQuery.isLoading ? (
                  <div className="flex items-center justify-center border-t border-[#edf1f7] px-5 py-10 text-[0.9rem] text-[#657084]">
                    <Loader2 size={18} className="mr-2 animate-spin" />
                    Loading shipment details
                  </div>
                ) : trackingError ? (
                  <div className="border-t border-[#edf1f7] p-5">
                    <NoticeBanner tone="error" message={trackingError} />
                  </div>
                ) : tracking ? (
                  <>
                    <dl className="grid gap-x-6 gap-y-4 border-t border-[#edf1f7] bg-[#f8fafc] px-5 py-4 sm:grid-cols-3">
                      <div>
                        <dt className="text-[0.8rem] text-[#7e8795]">Courier</dt>
                        <dd className="mt-0.5 text-[0.95rem] font-semibold text-[#1f2a3a]">
                          {/* 'other' is a parcel booked outside the integrations; buyers see the courier. */}
                          {tracking.courierName ||
                            (tracking.carrier === 'other'
                              ? 'Courier partner'
                              : formatStatus(tracking.carrier))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.8rem] text-[#7e8795]">Tracking number</dt>
                        <dd className="mt-0.5 flex items-center gap-1.5">
                          <span className="font-mono text-[0.92rem] font-semibold break-all text-[#1f2a3a] tabular-nums">
                            {tracking.awb}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyAwb(tracking.awb)}
                            className="rounded-md p-1.5 text-[#5f6b7c] transition hover:bg-[#e8eef6] hover:text-[#1f5f9f] focus-visible:ring-2 focus-visible:ring-[#1f5f9f]/40 focus-visible:outline-none active:scale-95"
                            aria-label={copied ? 'Tracking number copied' : 'Copy tracking number'}
                            title={copied ? 'Copied' : 'Copy'}
                          >
                            {copied ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.8rem] text-[#7e8795]">Expected delivery</dt>
                        <dd className="mt-0.5 text-[0.95rem] font-semibold text-[#1f2a3a]">
                          {tracking.estimatedDelivery
                            ? formatDate(tracking.estimatedDelivery)
                            : 'Not shared yet'}
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-5 border-t border-[#edf1f7] px-5 py-5">
                      {tracking.trackingUrl ? (
                        <a
                          href={tracking.trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-[#1f5f9f] underline-offset-4 transition hover:underline"
                        >
                          Track on the courier&apos;s site
                          <ExternalLink size={14} />
                        </a>
                      ) : null}

                      <ParcelPhotos files={tracking.parcelFiles} />

                      <div>
                        <h3 className="text-[0.95rem] font-semibold text-[#1f2a3a]">
                          Shipment updates
                        </h3>
                        {checkpoints.length > 0 ? (
                          <ol className="mt-4">
                            {checkpoints.map((cp, i) => {
                              const when = safeDate(cp.timestamp);
                              const isLatest = i === 0;
                              return (
                                <li
                                  key={`${cp.timestamp}-${i}`}
                                  className="relative flex gap-4 pb-5 last:pb-0"
                                >
                                  {i < checkpoints.length - 1 ? (
                                    <span
                                      aria-hidden
                                      className="absolute top-4 bottom-0 left-[5px] w-px bg-[#e3e9f1]"
                                    />
                                  ) : null}
                                  <span
                                    aria-hidden
                                    className={cn(
                                      'relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full',
                                      isLatest
                                        ? 'bg-[#1f5f9f] ring-4 ring-[#1f5f9f]/15'
                                        : 'bg-[#c5d2e2]'
                                    )}
                                  />
                                  <div className="min-w-0">
                                    <p
                                      className={cn(
                                        'text-[0.92rem]',
                                        isLatest ? 'font-semibold text-[#1f2a3a]' : 'text-[#3b4554]'
                                      )}
                                    >
                                      {cp.description}
                                    </p>
                                    <p className="mt-0.5 text-[0.8rem] text-[#7e8795] tabular-nums">
                                      {when
                                        ? `${DATE.format(when)}, ${TIME.format(when)}`
                                        : cp.timestamp}
                                      {cp.location ? ` · ${cp.location}` : ''}
                                    </p>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        ) : (
                          <p className="mt-2 text-[0.9rem] text-[#7e8795]">
                            The courier has not posted any updates yet. Check back in a few hours.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </article>
            ) : null}
          </>
        )}
      </section>
    </PanelShell>
  );
};

export default TrackOrderPanel;
