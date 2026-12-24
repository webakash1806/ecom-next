'use client';

import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { ExternalLink, Loader2, PackageSearch, Search, Truck } from 'lucide-react';

import { useGetPublicTrackingQuery } from '@/store/api/orderApi';
import type { PublicTracking } from '@/types/shipment.types';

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

const format = (formatter: Intl.DateTimeFormat, value: string): string => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : formatter.format(parsed);
};

const titleCase = (value: string): string =>
  value
    .replace(/_/g, ' ')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

/**
 * The stages a parcel moves through, in order. The carrier's canonical status
 * maps onto one of these so the buyer sees progress rather than a raw code.
 */
const STAGES = [
  { key: 'pending', label: 'Ready to dispatch' },
  { key: 'picked_up', label: 'Picked up' },
  { key: 'in_transit', label: 'In transit' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
];

/** Statuses that end the journey somewhere other than delivered. */
const EXCEPTION_STATUSES = new Set(['failed', 'returned']);

const stageIndexFor = (status: string | null): number => {
  if (!status) return -1;
  return STAGES.findIndex((stage) => stage.key === status);
};

const orderHeader = (data: PublicTracking) => (
  <div className="flex flex-wrap items-baseline justify-between gap-2">
    <p className="text-[1.05rem] font-semibold text-[#22262e]">#{data.orderNumber}</p>
    <p className="text-[0.82rem] text-[#7e8795]">Placed {format(DATE_FORMATTER, data.placedAt)}</p>
  </div>
);

interface ParcelTrackingProps {
  parcel: { courierName?: string | null } & Pick<
    PublicTracking,
    'carrier' | 'awb' | 'status' | 'estimatedDelivery' | 'trackingUrl' | 'checkpoints'
  >;
  heading: React.ReactNode;
}

/** Where one parcel is. An order can go out in several. */
const ParcelTracking = ({ parcel, heading }: ParcelTrackingProps) => {
  const currentStage = stageIndexFor(parcel.status);
  const isException = parcel.status ? EXCEPTION_STATUSES.has(parcel.status) : false;

  return (
    <section className="space-y-6">
      <div className="rounded-[12px] border border-[#e6edf4] bg-white p-4 sm:p-5">
        {heading}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
            <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
              Status
            </p>
            <p className="mt-1 text-[0.95rem] font-semibold text-[#2f343d]">
              {parcel.status === 'pending' ? STAGES[0].label : titleCase(parcel.status ?? '')}
            </p>
          </div>
          <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
            <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
              Courier
            </p>
            <p className="mt-1 text-[0.95rem] font-semibold text-[#2f343d]">
              {parcel.courierName ||
                (parcel.carrier === 'other' ? 'Courier partner' : titleCase(parcel.carrier ?? ''))}
            </p>
          </div>
          <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
            <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
              Tracking number
            </p>
            <p className="mt-1 text-[0.9rem] break-all text-[#2f343d]">{parcel.awb}</p>
          </div>
          <div className="rounded-[10px] border border-[#e6edf4] bg-[#f8fafc] p-3">
            <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-[#7e8795] uppercase">
              Expected delivery
            </p>
            <p className="mt-1 text-[0.9rem] text-[#2f343d]">
              {parcel.estimatedDelivery
                ? format(DATE_FORMATTER, parcel.estimatedDelivery)
                : 'Not available yet'}
            </p>
          </div>
        </div>

        {parcel.trackingUrl ? (
          <a
            href={parcel.trackingUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-[10px] border border-[#d7e5f5] bg-[#f5f9ff] px-3 py-2 text-sm font-semibold text-[#24548b] transition hover:border-[#bfd4ec] hover:bg-[#ecf5ff]"
          >
            Open courier tracking
            <ExternalLink size={14} />
          </a>
        ) : null}
      </div>

      {!isException ? (
        <div className="rounded-[12px] border border-[#e6edf4] bg-white p-4 sm:p-5">
          <ol className="flex flex-col gap-3 sm:flex-row sm:gap-2">
            {STAGES.map((stage, index) => {
              const reached = currentStage >= index;

              return (
                <li key={stage.key} className="flex flex-1 items-center gap-2 sm:flex-col">
                  <span
                    className={`h-1.5 w-full rounded-full ${reached ? 'bg-[#1f5f9f]' : 'bg-[#e6edf4]'}`}
                  />
                  <span
                    className={`shrink-0 text-[0.75rem] sm:text-center ${
                      reached ? 'font-semibold text-[#1f5f9f]' : 'text-[#9aa4b1]'
                    }`}
                  >
                    {stage.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {isException ? (
        <div className="rounded-[10px] border border-[#f2c2c6] bg-[#fff5f5] px-4 py-3 text-[0.88rem] text-[#b42318]">
          This shipment is marked {titleCase(parcel.status ?? '')}. Please contact support and quote
          your order number.
        </div>
      ) : null}

      <div className="rounded-[12px] border border-[#e6edf4] bg-white p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <Truck size={16} className="text-[#24548b]" />
          <h2 className="text-[0.95rem] font-semibold text-[#303642]">Tracking timeline</h2>
        </div>

        {parcel.checkpoints.length > 0 ? (
          <div className="space-y-3">
            {parcel.checkpoints.map((checkpoint, index) => (
              <div key={`${checkpoint.timestamp}-${index}`} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#1f5f9f]" />
                  {index < parcel.checkpoints.length - 1 ? (
                    <span className="mt-1 h-full w-px bg-[#d7e5f5]" />
                  ) : null}
                </div>
                <div className="rounded-[10px] border border-[#edf1f7] bg-[#f8fafc] px-3 py-2">
                  <p className="text-[0.88rem] font-semibold text-[#303642]">
                    {checkpoint.description}
                  </p>
                  <p className="mt-1 text-[0.8rem] text-[#7e8795]">
                    {checkpoint.location ? `${checkpoint.location} | ` : ''}
                    {format(DATE_TIME_FORMATTER, checkpoint.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-5 text-[0.88rem] text-[#5f6b7c]">
            Tracking updates will appear here as the courier scans your parcel.
          </p>
        )}
      </div>
    </section>
  );
};

const TrackOrder = () => {
  const navigate = useNavigate();
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [lookup, setLookup] = useState(orderNumber ?? '');
  const [lastParam, setLastParam] = useState(orderNumber);

  // Keep the input in step when the URL changes under us - e.g. the buyer
  // opens a second tracking link while this page is already mounted. React
  // supports adjusting state during render; an effect would cascade.
  if (orderNumber !== lastParam) {
    setLastParam(orderNumber);
    setLookup(orderNumber ?? '');
  }

  const { data, isFetching, isError, error } = useGetPublicTrackingQuery(orderNumber ?? '', {
    skip: !orderNumber,
  });

  const notFound = isError && (error as { status?: number } | undefined)?.status === 404;

  // The first parcel first, unless the buyer looked up another one by its tracking number.
  const parcels = [...(data?.parcels ?? (data?.awb ? [data] : []))]
    .reverse()
    .map((parcel, index) => ({ parcel, number: index + 1 }))
    .sort((a, b) => Number(b.parcel.awb === orderNumber) - Number(a.parcel.awb === orderNumber));

  const submitLookup = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = lookup.trim().replace(/^#/, '');
    if (trimmed) {
      navigate(`/track-order/${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-[1.6rem] font-semibold text-[#22262e]">Track your order</h1>
        <p className="mt-1 text-[0.9rem] text-[#5f6b7c]">
          Enter the order number from your confirmation email to see where your parcel is.
        </p>
      </div>

      <form onSubmit={submitLookup} className="mb-8 flex gap-2">
        <input
          value={lookup}
          onChange={(event) => setLookup(event.target.value)}
          placeholder="e.g. PP-500115"
          aria-label="Order number"
          className="w-full rounded-[10px] border border-[#dde5ee] bg-white px-3 py-2.5 text-[0.95rem] text-[#2f343d] transition outline-none focus:border-[#1f5f9f]"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-[#1f5f9f] px-4 py-2.5 text-[0.9rem] font-semibold text-white transition hover:bg-[#194f85]"
        >
          <Search size={16} />
          Track
        </button>
      </form>

      {!orderNumber ? (
        <p className="rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-6 text-center text-[0.9rem] text-[#5f6b7c]">
          Your order number is in the confirmation email we sent when you placed the order.
        </p>
      ) : isFetching ? (
        <div className="flex items-center justify-center gap-2 py-16 text-[0.9rem] text-[#5f6b7c]">
          <Loader2 size={18} className="animate-spin" />
          Looking up your order…
        </div>
      ) : notFound ? (
        <div className="rounded-[10px] border border-[#f2c2c6] bg-[#fff5f5] px-4 py-6 text-center">
          <PackageSearch size={22} className="mx-auto mb-2 text-[#b42318]" />
          <p className="text-[0.95rem] font-semibold text-[#b42318]">
            We couldn&apos;t find order {orderNumber}
          </p>
          <p className="mt-1 text-[0.85rem] text-[#8a5b5b]">
            Check the number against your confirmation email and try again.
          </p>
        </div>
      ) : isError ? (
        <div className="rounded-[10px] border border-[#f2c2c6] bg-[#fff5f5] px-4 py-6 text-center text-[0.9rem] text-[#b42318]">
          Something went wrong loading this order. Please try again in a moment.
        </div>
      ) : data ? (
        <div className="space-y-6">
          {parcels.length === 1 ? null : (
            <div className="rounded-[12px] border border-[#e6edf4] bg-white p-4 sm:p-5">
              {orderHeader(data)}
              {parcels.length ? null : (
                <p className="mt-4 rounded-[10px] border border-dashed border-[#d7e5f5] bg-[#f8fbff] px-4 py-5 text-[0.88rem] text-[#5f6b7c]">
                  Your order is {titleCase(data.orderStatus)}.
                  {['pending', 'on_hold', 'processing', 'ready_to_dispatch'].includes(
                    data.orderStatus
                  )
                    ? ' Tracking details will appear here as soon as it is booked with a courier.'
                    : ' There are no courier details for this order.'}
                </p>
              )}
            </div>
          )}

          {parcels.map(({ parcel, number }) => (
            <ParcelTracking
              key={number}
              parcel={parcel}
              heading={
                parcels.length === 1 ? (
                  orderHeader(data)
                ) : (
                  <h2 className="text-[1.05rem] font-semibold text-[#22262e]">Parcel {number}</h2>
                )
              }
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default TrackOrder;
