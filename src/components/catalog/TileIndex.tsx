import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Search } from 'lucide-react';

import ErrorView from '@/components/ErrorView';
import PrefetchLink from '@/components/PrefetchLink';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SHOP_PATH } from '@/helpers/catalog.helpers';

import TileGroups, { TileGroupsLoading } from './TileGroups';
import { type TileGroup, filterGroups } from './tile-groups';

type TileIndexProps = {
  /** "Categories" */
  title: string;
  /** "category" */
  one: string;
  /** "roller" */
  example: string;
  /** Not there while loading. */
  groups?: TileGroup[];
  /** Lists the groups at the side too. */
  hasSide?: boolean;
  error?: unknown;
  onRetry: () => void;
};

/** A page that lists everything of one kind, with a search that works while typing: categories, brands. */
const TileIndex = ({ title, one, example, groups, hasSide, error, onRetry }: TileIndexProps) => {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const shownGroups = useMemo(() => filterGroups(groups ?? [], search), [groups, search]);
  const words = search.trim();
  const many = title.toLowerCase();

  const handleSearch = (value: string) => {
    setSearch(value);
    // Kept in the address, so Back brings the same list. Nothing is loaded again.
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set('search', value.trim());
    else url.searchParams.delete('search');
    window.history.replaceState(null, '', url);
  };

  return (
    <div className="mx-auto w-full max-w-8xl lg:px-3 lg:pt-6 lg:pb-10">
      <div className="flex items-center justify-between gap-6 bg-white p-3 lg:mb-5 lg:bg-transparent lg:p-0">
        {/* Phones start with the search box, like the product lists. */}
        <h1 className="text-2xl font-semibold text-foreground max-lg:sr-only">{title}</h1>
        <div role="search" className="w-full lg:max-w-[360px]">
          <Input
            type="search"
            aria-label={`Search ${many}`}
            placeholder={`Search ${many}, e.g. ${example}`}
            startIcon={<Search aria-hidden size={18} />}
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
          />
        </div>
      </div>

      {shownGroups.length > 0 ? (
        <TileGroups groups={shownGroups} sideLabel={hasSide ? `${title} by group` : undefined} />
      ) : groups && words ? (
        <div className="bg-white px-5 py-12 text-center lg:rounded-[8px] lg:border lg:border-input">
          <h2 className="text-base font-semibold text-balance text-foreground lg:text-xl">
            No {one} is called “{words}”
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">It may be the name of a product.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <PrefetchLink
              to={`${SHOP_PATH}?search=${encodeURIComponent(words)}`}
              className={buttonVariants()}
            >
              Search products
            </PrefetchLink>
            <Button variant="outline" onClick={() => handleSearch('')}>
              Show all {many}
            </Button>
          </div>
        </div>
      ) : groups ? (
        <p className="bg-white px-5 py-12 text-center text-sm text-muted-foreground">
          There are no {many} yet.
        </p>
      ) : error ? (
        <ErrorView error={error} title={`We couldn't load the ${many}`} onRetry={onRetry} />
      ) : (
        <TileGroupsLoading hasSide={hasSide} />
      )}
    </div>
  );
};

export default TileIndex;
