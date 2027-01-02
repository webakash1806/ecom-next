import { type MouseEvent, useEffect, useRef, useState } from 'react';

import { ChevronRight } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import { cn } from '@/lib/utils';

import SideList, { SIDE_CONTENT, SIDE_LAYOUT, SIDE_RAIL } from './SideList';
import TileLink from './TileLink';
import type { TileGroup } from './tile-groups';

const GRID =
  'grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-[repeat(auto-fill,minmax(128px,1fr))] lg:gap-x-4 lg:gap-y-6';
type TileGroupsProps = {
  groups: TileGroup[];
  /** Names the list of groups at the side. Without it there is none. */
  sideLabel?: string;
};

/** All the tiles under their group, with the groups in reach at the side. */
const TileGroups = ({ groups, sideLabel }: TileGroupsProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState(groups[0]?.id);
  const currentId = groups.some(({ id }) => id === activeId) ? activeId : groups[0]?.id;

  useEffect(() => {
    const root = rootRef.current;
    const header = document.querySelector('header');
    if (!root || !header) return;

    const update = () => {
      const sections = [...root.querySelectorAll<HTMLElement>('section[data-group]')];
      const passed = sections.filter(
        (section) => section.getBoundingClientRect().top <= header.offsetHeight + 60
      );
      const current = passed.at(-1) ?? sections[0];
      if (current?.dataset.group) setActiveId(current.dataset.group);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [groups]);

  const goTo = (event: MouseEvent, id: string) => {
    event.preventDefault();
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rootRef.current
      ?.querySelector(`section[data-group="${id}"]`)
      ?.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
  };

  return (
    <div ref={rootRef} className={SIDE_LAYOUT}>
      {sideLabel ? (
        <SideList
          label={sideLabel}
          items={groups.map((group) => ({
            id: group.id,
            name: group.name,
            to: `#${group.id}`,
            pictures: group.pictures ?? [],
          }))}
          currentId={currentId}
          currentKind="location"
          onSelect={goTo}
        />
      ) : null}

      <div className={cn(SIDE_CONTENT, 'space-y-8 px-3 lg:space-y-12')}>
        {groups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            data-group={group.id}
            aria-labelledby={`${group.id}-title`}
            className="scroll-mt-[calc(var(--header-height,93px)+16px)]"
          >
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 lg:mb-5">
              <h2
                id={`${group.id}-title`}
                className="text-base font-semibold text-foreground lg:text-xl"
              >
                {group.name}
              </h2>
              {group.to ? (
                <PrefetchLink
                  to={group.to}
                  aria-label={`See all ${group.name}`}
                  className="inline-flex items-center text-xs font-medium text-primary underline-offset-4 hover:underline lg:text-sm"
                >
                  See all
                  <ChevronRight aria-hidden size={16} />
                </PrefetchLink>
              ) : null}
            </div>
            <ul className={GRID}>
              {group.tiles.map((tile) => (
                <li key={tile.id}>
                  <TileLink tile={tile} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export const TileGroupsLoading = ({ hasSide = false }: { hasSide?: boolean }) => (
  <div aria-hidden className={SIDE_LAYOUT}>
    {hasSide ? (
      <div className={SIDE_RAIL}>
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex justify-center px-1.5 py-3 lg:justify-start lg:px-3 lg:py-2">
            <div className="size-12 animate-pulse rounded-[8px] bg-white lg:size-10" />
          </div>
        ))}
      </div>
    ) : null}
    <div className={cn(SIDE_CONTENT, 'px-3')}>
      <div className="mb-5 h-5 w-32 animate-pulse rounded-[6px] bg-muted" />
      <div className={GRID}>
        {Array.from({ length: 15 }, (_, index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <div className="aspect-square w-full max-w-24 animate-pulse rounded-[8px] bg-muted" />
            <div className="h-3 w-3/4 animate-pulse rounded-[6px] bg-muted" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default TileGroups;
