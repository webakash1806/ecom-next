import { useState } from 'react';

import { ChevronDown, ChevronRight, Grid2x2 } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import { getCategoryProductsPath } from '@/helpers/catalog.helpers';
import { type CatalogCategoryNode, useCategoriesTreeQuery } from '@/hooks/useCatalog.hooks';

type CategoryTreeDropdownProps = {
  onNavigate?: () => void;
  variant?: 'desktop' | 'mobile';
};

type CategoryTreeItemProps = {
  category: CatalogCategoryNode;
  expandedCategoryIds: Set<number>;
  level: number;
  onNavigate?: () => void;
  onToggleCategory: (categoryId: number) => void;
};

const getCategoryRoute = (categoryId: number) => getCategoryProductsPath(categoryId);

const CategoryThumb = ({
  category: { imageUrl, imageSrcSet, name },
}: {
  category: CatalogCategoryNode;
}) => {
  const [hasImageError, setHasImageError] = useState(false);
  const showImage = Boolean(imageUrl && !hasImageError);

  if (showImage) {
    return (
      <img
        sizes="24px"
        srcSet={imageSrcSet ?? undefined}
        src={imageUrl as string}
        alt={name}
        loading="lazy"
        onError={() => setHasImageError(true)}
        className="h-6 w-6 rounded object-contain"
      />
    );
  }

  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-slate-200 text-slate-500">
      <Grid2x2 size={12} />
    </span>
  );
};

type DesktopCategoryTreeProps = {
  categories: CatalogCategoryNode[];
  onNavigate?: () => void;
};

type DesktopCategoryListItemProps = {
  category: CatalogCategoryNode;
  isActive: boolean;
  onHover?: () => void;
  onNavigate?: () => void;
  showThumb?: boolean;
};

const DesktopCategoryListItem = ({
  category,
  isActive,
  onHover,
  onNavigate,
  showThumb = false,
}: DesktopCategoryListItemProps) => {
  return (
    <li>
      <PrefetchLink
        to={getCategoryRoute(category.id)}
        onClick={(event) => {
          onHover?.();

          if (category.children.length > 0) {
            event.preventDefault();
            return;
          }

          onNavigate?.();
        }}
        onMouseEnter={onHover}
        onFocus={onHover}
        className={`group flex w-full items-center gap-2 px-3 py-2 transition-colors ${
          isActive ? 'bg-white' : 'hover:bg-white/80'
        }`}
      >
        {showThumb ? <CategoryThumb category={category} /> : null}
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-slate-700">
          {category.name} ({category.productCount})
        </span>
        {category.children.length > 0 ? (
          <ChevronRight
            size={16}
            className={`shrink-0 ${isActive ? 'text-slate-700' : 'text-slate-500'}`}
          />
        ) : null}
      </PrefetchLink>
    </li>
  );
};

const DesktopCategoryTree = ({ categories, onNavigate }: DesktopCategoryTreeProps) => {
  const [hoveredRootId, setHoveredRootId] = useState<number | null>(null);
  const [hoveredChildId, setHoveredChildId] = useState<number | null>(null);

  const activeRootCategory =
    categories.find((category) => category.id === hoveredRootId) ?? categories[0] ?? null;
  const rootChildren = activeRootCategory?.children ?? [];
  const activeChildCategory =
    rootChildren.find((category) => category.id === hoveredChildId) ?? null;
  const activeGrandChildren = activeChildCategory?.children ?? [];
  const showGrandChildrenColumn = activeGrandChildren.length > 0;
  const desktopTreeClassName = showGrandChildrenColumn
    ? 'grid w-[960px] grid-cols-3 border border-slate-200 bg-[#f1f1f1]'
    : 'grid w-[640px] grid-cols-2 border border-slate-200 bg-[#f1f1f1]';

  return (
    <div className={desktopTreeClassName}>
      <div className="border-r border-slate-200">
        <ul className="max-h-[460px] overflow-y-auto py-0.5" data-lenis-prevent="">
          {categories.map((category) => (
            <DesktopCategoryListItem
              key={category.id}
              category={category}
              isActive={activeRootCategory?.id === category.id}
              onHover={() => {
                setHoveredRootId(category.id);
                setHoveredChildId(null);
              }}
              onNavigate={onNavigate}
              showThumb
            />
          ))}
        </ul>
        <div className="border-t border-slate-200 bg-[#f7f7f7] px-4 py-3 text-center">
          <PrefetchLink
            to="/categories"
            onClick={onNavigate}
            className="text-[14px] font-semibold text-[#1f5f9f] transition-colors hover:text-[#194d81]"
          >
            View All
          </PrefetchLink>
        </div>
      </div>

      <div className={`${showGrandChildrenColumn ? 'border-r border-slate-200' : ''} bg-[#f7f7f7]`}>
        {rootChildren.length > 0 ? (
          <ul className="max-h-[460px] overflow-y-auto py-0.5" data-lenis-prevent="">
            {rootChildren.map((category) => (
              <DesktopCategoryListItem
                key={category.id}
                category={category}
                isActive={activeChildCategory?.id === category.id}
                onHover={() => setHoveredChildId(category.id)}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        ) : (
          <div className="max-h-[460px] min-h-8" />
        )}
      </div>

      {showGrandChildrenColumn ? (
        <div>
          <ul className="max-h-[460px] overflow-y-auto py-0.5" data-lenis-prevent="">
            {activeGrandChildren.map((category) => (
              <li key={category.id}>
                <PrefetchLink
                  to={getCategoryRoute(category.id)}
                  onClick={onNavigate}
                  className="flex w-full items-center px-4 py-2 text-[14px] font-medium text-slate-700 transition-colors hover:bg-white"
                >
                  <span className="truncate">
                    {category.name} ({category.productCount})
                  </span>
                </PrefetchLink>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

const CategoryTreeItem = ({
  category,
  expandedCategoryIds,
  level,
  onNavigate,
  onToggleCategory,
}: CategoryTreeItemProps) => {
  const hasChildren = category.children.length > 0;
  const isExpanded = expandedCategoryIds.has(category.id);
  const leftPadding = level * 14;

  return (
    <li className="w-full">
      <div
        className="group flex w-full items-center gap-2 rounded-md px-2 py-2 transition-colors hover:bg-white"
        style={{ paddingLeft: `${8 + leftPadding}px` }}
      >
        <PrefetchLink
          to={getCategoryRoute(category.id)}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <CategoryThumb category={category} />
          <span className="truncate text-[17px] font-semibold text-slate-700">
            {category.name} ({category.productCount})
          </span>
        </PrefetchLink>

        {hasChildren ? (
          <button
            type="button"
            aria-label={isExpanded ? `Collapse ${category.name}` : `Expand ${category.name}`}
            onClick={() => onToggleCategory(category.id)}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronDown
              size={16}
              className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
          </button>
        ) : (
          <ChevronRight size={16} className="text-slate-500" />
        )}
      </div>

      {hasChildren && isExpanded && (
        <ul className="space-y-1 py-1">
          {category.children.map((childCategory) => (
            <CategoryTreeItem
              key={childCategory.id}
              category={childCategory}
              level={level + 1}
              expandedCategoryIds={expandedCategoryIds}
              onNavigate={onNavigate}
              onToggleCategory={onToggleCategory}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const CategoryTreeDropdown = ({ onNavigate, variant = 'desktop' }: CategoryTreeDropdownProps) => {
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<number>>(new Set());
  const { data, isLoading, isFetching, isError } = useCategoriesTreeQuery();

  const categories = data?.results ?? [];
  const isCategoriesLoading = isLoading || isFetching;

  const toggleCategory = (categoryId: number) => {
    setExpandedCategoryIds((currentSet) => {
      const nextSet = new Set(currentSet);
      if (nextSet.has(categoryId)) {
        nextSet.delete(categoryId);
      } else {
        nextSet.add(categoryId);
      }
      return nextSet;
    });
  };

  const wrapperClassName =
    variant === 'desktop'
      ? 'bg-[#f1f1f1]'
      : 'max-h-[60vh] overflow-y-auto rounded-md bg-white px-2 py-2';

  if (isCategoriesLoading) {
    if (variant === 'desktop') {
      return (
        <div className={wrapperClassName} data-lenis-prevent="">
          <div className="grid w-[640px] grid-cols-2 border border-slate-200 bg-[#f1f1f1]">
            {Array.from({ length: 2 }).map((_, columnIndex) => (
              <div
                key={`desktop-category-skeleton-column-${columnIndex}`}
                className="border-r border-slate-200 last:border-r-0"
              >
                <div className="space-y-2 p-3">
                  {Array.from({ length: 9 }).map((__, rowIndex) => (
                    <div
                      key={`desktop-category-skeleton-${columnIndex}-${rowIndex}`}
                      className="h-10 animate-pulse rounded-md bg-slate-200"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className={wrapperClassName} data-lenis-prevent="">
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={`category-skeleton-${index}`}
              className="h-10 animate-pulse rounded-md bg-slate-200"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    if (variant === 'desktop') {
      return (
        <div className={wrapperClassName} data-lenis-prevent="">
          <div className="w-[640px] border border-slate-200 bg-[#f1f1f1] p-4">
            <p className="text-sm font-medium text-rose-600">
              Unable to load categories right now.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className={wrapperClassName} data-lenis-prevent="">
        <p className="px-2 py-3 text-sm font-medium text-rose-600">
          Unable to load categories right now.
        </p>
      </div>
    );
  }

  if (categories.length === 0) {
    return null;
  }

  if (variant === 'desktop') {
    return <DesktopCategoryTree categories={categories} onNavigate={onNavigate} />;
  }

  return (
    <div className={wrapperClassName} data-lenis-prevent="">
      <ul className="space-y-1">
        {categories.map((category) => (
          <CategoryTreeItem
            key={category.id}
            category={category}
            level={0}
            expandedCategoryIds={expandedCategoryIds}
            onNavigate={onNavigate}
            onToggleCategory={toggleCategory}
          />
        ))}
      </ul>
      <div className="px-2 py-2 text-center">
        <PrefetchLink
          to="/categories"
          onClick={onNavigate}
          className="inline-flex items-center justify-center text-lg font-semibold text-[#1f5f9f] transition-colors hover:text-[#194d81]"
        >
          View All
        </PrefetchLink>
      </div>
    </div>
  );
};

export default CategoryTreeDropdown;
