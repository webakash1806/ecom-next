'use client';

import type * as React from 'react';
import { useRef, useState } from 'react';

import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Popover } from 'radix-ui';

import { BOX_LOOK, LIST_ITEM_LOOK, LIST_LOOK } from '@/components/ui/field-look';
import { SELECT_TRIGGER_CLASSNAME } from '@/components/ui/select';
import { searchCountries } from '@/helpers/country.helpers';
import { cn } from '@/lib/utils';

type CountrySelectProps = {
  /** The country's name. */
  value: string;
  onChange: (country: string) => void;
  invalid?: boolean;
  className?: string;
  ref?: React.Ref<HTMLButtonElement>;
};

/** Every country, with a search box on top. */
const CountrySelect = ({ value, onChange, invalid, className, ref }: CountrySelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const countries = isOpen ? searchCountries(search) : [];

  const pick = (country: string) => {
    setIsOpen(false);
    if (country !== value) onChange(country);
  };

  // Up and down move between the search box and the countries.
  const moveFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('input, [role=option]')];
    stops[stops.indexOf(document.activeElement as HTMLElement) + step]?.focus();
  };

  return (
    // Modal, or the list cannot be scrolled while a drawer is open. Its height is fixed, or the box
    // jumps to the other side of the field while the search makes it shorter.
    <Popover.Root
      modal
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setSearch('');
      }}
    >
      <Popover.Trigger
        ref={ref}
        type="button"
        role="combobox"
        aria-label="Country"
        aria-invalid={invalid || undefined}
        className={cn(SELECT_TRIGGER_CLASSNAME, className)}
      >
        <span className={cn(!value && 'text-muted-foreground/50')}>
          {value || 'Select country'}
        </span>
        <ChevronsUpDown className="opacity-60" size={16} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={8}
          aria-label="Country"
          data-lenis-prevent=""
          className={cn(
            'bg-popover text-popover-foreground z-50 flex h-[min(20rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-56 flex-col overflow-hidden',
            LIST_LOOK
          )}
          onKeyDown={moveFocus}
          onOpenAutoFocus={() =>
            // The list gets its height a moment after it opens.
            requestAnimationFrame(() =>
              listRef.current
                ?.querySelector('[aria-selected=true]')
                ?.scrollIntoView({ block: 'center' })
            )
          }
        >
          <div className="relative border-b border-black/10 p-2">
            <Search
              className="text-muted-foreground absolute top-1/2 left-4 -translate-y-1/2"
              size={16}
            />
            <input
              type="text"
              autoComplete="off"
              aria-label="Search country"
              placeholder="Search country"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                if (listRef.current) listRef.current.scrollTop = 0;
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                if (search.trim() && countries[0]) pick(countries[0]);
              }}
              className={cn(BOX_LOOK, 'w-full pr-3 pl-8 outline-none')}
            />
          </div>
          <div
            ref={listRef}
            role="listbox"
            aria-label="Countries"
            className="min-h-0 flex-1 overflow-y-auto p-1"
          >
            {countries.map((country) => (
              <button
                key={country}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={country === value}
                onClick={() => pick(country)}
                className={cn(
                  'hover:bg-muted flex w-full items-center justify-between gap-2 text-left outline-none',
                  LIST_ITEM_LOOK,
                  country === value && 'bg-muted/60'
                )}
              >
                {country}
                {country === value ? <Check className="shrink-0" size={16} /> : null}
              </button>
            ))}
            {isOpen && !countries.length ? (
              <p className="text-muted-foreground px-3 py-2 text-sm">No country found.</p>
            ) : null}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
};

export default CountrySelect;
