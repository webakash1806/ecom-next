import { Link } from 'react-router-dom';

import { ChevronRight, House } from 'lucide-react';

import RichText from '@/components/RichText';
import ShopProductGrid from '@/components/shop/ShopProductGrid';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CatalogProductList } from '@/types/catalog.types';

import SideList, { SIDE_CONTENT, SIDE_LAYOUT, type SideItem } from './SideList';
import { TileGroupsLoading } from './TileGroups';

/** As wide as the boxes on the home page. */
const PAGE = 'mx-auto w-full max-w-8xl lg:px-3 lg:py-6';
const PRODUCT_GRID =
  'grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4 xl:gap-3 min-[85rem]:grid-cols-5';
/** Of the 15 products, only as many as fill whole rows: 14 in twos, 12 in fours. */
const WHOLE_ROWS = 'max-sm:[&>:nth-child(n+15)]:hidden xl:max-[85rem]:[&>:nth-child(n+13)]:hidden';

type SidePageProps = {
  name: string;
  /** The pages above this one, top one first. The first lists everything of this kind. */
  path: { name: string; to: string }[];
  side?: { label: string; items: SideItem[]; currentId: string };
  description?: string | null;
  products?: CatalogProductList;
  productCount: number;
  allProductsPath: string;
  /** The prices came with the page and may still change to the visitor's currency. */
  hasServerPrices: boolean;
};

/** One category or brand: the others at the side, its products beside them. */
const SidePage = ({
  name,
  path,
  side,
  description,
  products,
  productCount,
  allProductsPath,
  hasServerPrices,
}: SidePageProps) => {
  const count = `${productCount.toLocaleString('en-IN')} ${productCount === 1 ? 'item' : 'items'}`;
  const shown = products?.results ?? [];
  const hasMore = (products?.totalResults ?? 0) > shown.length;

  return (
    <div className={PAGE}>
      <nav aria-label="breadcrumb" className="mb-4 max-lg:hidden">
        <ol className="flex flex-wrap items-center gap-0.5 text-xs text-muted-foreground">
          <li>
            <Link to="/" aria-label="Home" className="hover:text-primary">
              <House size={14} />
            </Link>
          </li>
          {path.map((step) => (
            <li key={step.to} className="flex items-center gap-0.5">
              <ChevronRight aria-hidden size={14} />
              <Link to={step.to} className="hover:text-primary">
                {step.name}
              </Link>
            </li>
          ))}
          <li aria-current="page" className="flex items-center gap-0.5 font-medium text-foreground">
            <ChevronRight aria-hidden size={14} />
            {name}
          </li>
        </ol>
      </nav>

      <div className={SIDE_LAYOUT}>
        {side ? <SideList {...side} currentKind="page" /> : null}

        <div className={cn(SIDE_CONTENT, 'px-2')}>
          <header className="mb-3 flex items-start justify-between gap-3 px-1 lg:mb-5 lg:px-0">
            <div className="min-w-0">
              <h1 className="text-base leading-snug font-semibold text-balance text-foreground lg:text-xl">
                {name}
              </h1>
              {productCount > 0 ? (
                <p className="text-xs text-muted-foreground tabular-nums lg:text-sm">{count}</p>
              ) : null}
            </div>
            {shown.length > 0 ? (
              <Link
                to={allProductsPath}
                className="inline-flex shrink-0 items-center text-xs leading-[22px] font-medium text-primary underline-offset-4 hover:underline lg:text-sm lg:leading-7"
              >
                See all
                <ChevronRight aria-hidden size={16} />
              </Link>
            ) : null}
          </header>

          {description ? (
            <div className="mb-4 max-w-[72ch] px-1 text-sm leading-6 text-foreground lg:px-0">
              <RichText html={description} />
            </div>
          ) : null}

          {shown.length > 0 ? (
            <section className={cn(hasServerPrices && 'server-prices')}>
              <h2 className="sr-only">Products</h2>
              <ShopProductGrid
                currency={products?.currency}
                gridClassName={cn(PRODUCT_GRID, hasMore && WHOLE_ROWS)}
                isLoading={false}
                products={shown}
              />
              {hasMore ? (
                <div className="mt-5 text-center lg:mt-8">
                  <Link
                    to={allProductsPath}
                    className={cn(buttonVariants({ size: 'lg' }), 'max-sm:w-full')}
                  >
                    See all {count}
                  </Link>
                </div>
              ) : null}
            </section>
          ) : (
            <section className="px-2 py-10 text-center">
              <h2 className="text-base font-semibold text-foreground lg:text-xl">
                No products here yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-[45ch] text-sm text-balance text-muted-foreground">
                Tell us what you are looking for and we will check if we can get it for you.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Link to="/contact" className={buttonVariants()}>
                  Contact us
                </Link>
                <Link to={path[0].to} className={buttonVariants({ variant: 'outline' })}>
                  See all {path[0].name.toLowerCase()}
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export const SidePageLoading = () => (
  <div className={PAGE}>
    <TileGroupsLoading hasSide />
  </div>
);

export default SidePage;
