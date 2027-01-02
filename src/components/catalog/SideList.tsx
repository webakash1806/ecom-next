import { type MouseEvent, useEffect, useRef } from 'react';

import PrefetchLink from '@/components/PrefetchLink';
import { cn } from '@/lib/utils';

import TilePicture from './TilePicture';
import type { Picture } from './tile-groups';

/** The side list and what is beside it. */
export const SIDE_LAYOUT =
  'flex border-t border-input bg-muted lg:gap-6 lg:border-0 lg:bg-transparent';
export const SIDE_RAIL =
  'sticky top-[var(--header-height,93px)] w-[88px] shrink-0 self-start lg:top-[calc(var(--header-height,153px)+16px)] lg:w-60';
export const SIDE_CONTENT =
  'min-w-0 flex-1 bg-white pt-4 pb-8 lg:rounded-[8px] lg:border lg:border-input lg:p-6';

/** A long list scrolls by itself: as tall as the screen without the header (and the phone menu). */
const OWN_SCROLL =
  'slim-scroll relative max-h-[calc(100dvh-var(--header-height,93px)-64px)] overflow-y-auto max-lg:[scrollbar-width:none] md:max-h-[calc(100dvh-var(--header-height,93px))] lg:max-h-[calc(100dvh-var(--header-height,153px)-32px)] lg:pr-2';

export type SideItem = { id: string; name: string; to: string; pictures: Picture[]; initials?: string };

type SideListProps = {
  label: string;
  items: SideItem[];
  currentId?: string;
  /** What the current one is: this page, or a place on it. */
  currentKind: 'page' | 'location';
  onSelect?: (event: MouseEvent, id: string) => void;
};

/** Always in reach at the side, also on phones. */
const SideList = ({ label, items, currentId, currentKind, onSelect }: SideListProps) => {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const layout = listRef.current?.parentElement?.parentElement;
    const header = document.querySelector('header');
    if (!layout || !header) return;
    const measure = () =>
      layout.style.setProperty('--header-height', `${header.offsetHeight}px`);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // In a long list the current one may be far down.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current]');
    if (!list || !current) return;
    list.scrollTop = current.offsetTop - (list.clientHeight - current.offsetHeight) / 2;
  }, [currentId]);

  return (
    <nav aria-label={label} className={SIDE_RAIL}>
      <ul ref={listRef} className={cn(OWN_SCROLL, 'lg:space-y-1')}>
        {items.map(({ id, name, to, pictures, initials }) => {
          const isCurrent = id === currentId;
          const Item = onSelect ? 'a' : PrefetchLink;
          const target = onSelect
            ? { href: to, onClick: (event: MouseEvent) => onSelect(event, id) }
            : { to };
          return (
            <li key={id}>
              <Item
                {...(target as { to: string })}
                aria-current={isCurrent ? currentKind : undefined}
                className={cn(
                  'flex flex-col items-center gap-1.5 px-1.5 py-3 text-center text-xs leading-4 break-words transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset',
                  'lg:flex-row lg:gap-3 lg:rounded-[8px] lg:px-3 lg:py-2 lg:text-left lg:text-sm lg:leading-5',
                  isCurrent
                    ? 'bg-white font-semibold text-primary lg:bg-primary/10'
                    : 'text-foreground hover:text-primary lg:hover:bg-primary/5'
                )}
              >
                <TilePicture
                  pictures={pictures}
                  initials={initials}
                  sizes="48px"
                  className="w-12 shrink-0 bg-white lg:w-10"
                />
                <span className="max-w-full min-w-0">{name}</span>
              </Item>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default SideList;
