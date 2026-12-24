import React from 'react';

import { Check, Copy, ExternalLink, Loader2 } from 'lucide-react';

import { getApiErrorStatus, handleApiError } from '@/helpers/error.helpers';
import type { useMyOrderTrackingQuery } from '@/hooks/useOrders.hooks';
import { cn } from '@/lib/utils';
import type { ShipmentParcel } from '@/types/shipment.types';

import ParcelPhotos from './ParcelPhotos';
import { NoticeBanner } from './ProfileFormControls';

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

/** "in_transit" -> "In transit" (sentence case). */
const formatStatus = (status: string) => {
  const text = status.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** One parcel. `number` is only given when the order went out in several. */
const Parcel = ({ parcel: tracking, number }: { parcel: ShipmentParcel; number?: number }) => {
  const [copied, setCopied] = React.useState(false);

  const copyAwb = async (awb: string) => {
    try {
      await navigator.clipboard.writeText(awb);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked - the number is on screen to select.
    }
  };

  // Newest first, so the latest update is what the customer reads.
  const checkpoints = [...tracking.checkpoints].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
  );

  return (
    <>
      {number || tracking.items.length ? (
        <div className="border-t border-[#edf1f7] px-5 py-4">
          <h3 className="text-[0.95rem] font-semibold text-[#1f2a3a]">
            {number ? `Parcel ${number}` : 'In this parcel'}
          </h3>
          {tracking.items.length ? (
            <ul className="mt-1.5 space-y-1 text-[0.9rem] text-[#3b4554]">
              {tracking.items.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="shrink-0 text-[#657084] tabular-nums">{item.quantity} ×</span>
                  <span className="min-w-0 break-words">{item.name}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <dl className="grid gap-x-6 gap-y-4 border-t border-[#edf1f7] bg-[#f8fafc] px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-[0.8rem] text-[#7e8795]">Shipment status</dt>
          <dd className="mt-0.5 text-[0.95rem] font-semibold text-[#1f2a3a]">
            {/* Booked, and waiting for the courier to collect it. */}
            {tracking.status === 'pending' ? 'Ready to dispatch' : formatStatus(tracking.status)}
          </dd>
        </div>
        <div>
          <dt className="text-[0.8rem] text-[#7e8795]">Courier</dt>
          <dd className="mt-0.5 text-[0.95rem] font-semibold text-[#1f2a3a]">
            {/* 'other' is a parcel booked outside the integrations; buyers see the courier. */}
            {tracking.courierName ||
              (tracking.carrier === 'other' ? 'Courier partner' : formatStatus(tracking.carrier))}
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
            {tracking.estimatedDelivery ? formatDate(tracking.estimatedDelivery) : 'Not shared yet'}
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
          <h3 className="text-[0.95rem] font-semibold text-[#1f2a3a]">Shipment updates</h3>
          {checkpoints.length > 0 ? (
            <ol className="mt-4">
              {checkpoints.map((cp, i) => {
                const when = safeDate(cp.timestamp);
                const isLatest = i === 0;
                return (
                  <li key={`${cp.timestamp}-${i}`} className="relative flex gap-4 pb-5 last:pb-0">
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
                        isLatest ? 'bg-[#1f5f9f] ring-4 ring-[#1f5f9f]/15' : 'bg-[#c5d2e2]'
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
                        {when ? `${DATE.format(when)}, ${TIME.format(when)}` : cp.timestamp}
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
  );
};

interface ShipmentDetailsProps {
  query: Pick<ReturnType<typeof useMyOrderTrackingQuery>, 'currentData' | 'error' | 'isFetching'>;
}

/** Courier, tracking number, parcel photos and updates for an order booked with a courier. */
const ShipmentDetails = ({ query }: ShipmentDetailsProps) => {
  // currentData, not data: data still holds the previous order's parcel while switching.
  const tracking = query.currentData;

  if (!tracking && query.isFetching) {
    return (
      <div className="flex items-center justify-center border-t border-[#edf1f7] px-5 py-10 text-[0.9rem] text-[#657084]">
        <Loader2 size={18} className="mr-2 animate-spin" />
        Loading shipment details
      </div>
    );
  }

  if (query.error) {
    // 404 is an order with no shipment on record (older orders), not a failure.
    return getApiErrorStatus(query.error) === 404 ? (
      <p className="border-t border-[#edf1f7] bg-[#f8fafc] px-5 py-4 text-[0.9rem] text-[#5f6b7c]">
        Tracking details are not available for this order.
      </p>
    ) : (
      <div className="border-t border-[#edf1f7] p-5">
        <NoticeBanner tone="error" message={handleApiError(query.error).message} />
      </div>
    );
  }

  if (!tracking) return null;

  // The first parcel first, so "Parcel 1" stays the same one when the next is sent.
  const parcels = [...(tracking.parcels ?? [tracking])].reverse();
  return parcels.map((parcel, i) => (
    <Parcel
      key={`${parcel.awb}-${i}`}
      parcel={parcel}
      number={parcels.length > 1 ? i + 1 : undefined}
    />
  ));
};

export default ShipmentDetails;
