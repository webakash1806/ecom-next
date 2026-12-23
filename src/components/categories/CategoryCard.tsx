import { useState } from 'react';

import PrefetchLink from '@/components/PrefetchLink';
import { getCategoryProductsPath } from '@/helpers/catalog.helpers';
import type { CatalogCategory } from '@/types/catalog.types';

import { CATEGORY_PLACEHOLDER_IMAGE_URL } from './categories.constants';

type CategoryCardProps = {
  category: CatalogCategory;
};

const CategoryCard = ({ category }: CategoryCardProps) => {
  const [hasImageError, setHasImageError] = useState(false);
  const imageUrl =
    !hasImageError && category.imageUrl ? category.imageUrl : CATEGORY_PLACEHOLDER_IMAGE_URL;

  return (
    <PrefetchLink
      to={getCategoryProductsPath(category.id)}
      className="group block h-full overflow-hidden rounded-[5px] border border-[#e5e5e5] bg-white p-2.5 text-center text-[13px] [filter:drop-shadow(0_0_15px_rgba(20,85,172,0.05))]"
    >
      <img
        sizes="70px"
        srcSet={(!hasImageError && category.imageSrcSet) || undefined}
        src={imageUrl}
        alt={category.name}
        loading="lazy"
        onError={() => setHasImageError(true)}
        className="mx-auto h-20 w-[70px] object-contain transition-transform duration-500 ease-in-out group-hover:scale-110"
      />
      <div className="mt-1 [display:-webkit-box] overflow-hidden text-[13px] leading-[1.35] text-[#3c3c3c] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
        {category.name}
      </div>
    </PrefetchLink>
  );
};

export default CategoryCard;
