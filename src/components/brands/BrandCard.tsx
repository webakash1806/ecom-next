import PrefetchLink from '@/components/PrefetchLink';
import { getBrandLogoUrl } from '@/config/brandLogos';
import { getBrandProductsPath } from '@/helpers/catalog.helpers';
import type { CatalogBrand } from '@/types/catalog.types';

import { BRAND_PLACEHOLDER_IMAGE_URL } from './brands.constants';

type BrandCardProps = {
  brand: CatalogBrand;
};

const BrandCard = ({ brand }: BrandCardProps) => {
  const logoUrl = brand.imageUrl ?? getBrandLogoUrl(brand.name) ?? BRAND_PLACEHOLDER_IMAGE_URL;

  return (
    <PrefetchLink
      to={getBrandProductsPath(brand.name)}
      className="group block h-full overflow-hidden rounded-[5px] border border-[#e5e5e5] bg-white p-2.5 text-center text-[13px] [filter:drop-shadow(0_0_15px_rgba(20,85,172,0.05))]"
    >
      <img
        sizes="70px"
        srcSet={brand.imageSrcSet ?? undefined}
        src={logoUrl}
        alt={brand.name}
        loading="lazy"
        className="mx-auto h-20 w-[70px] object-contain transition-transform duration-500 ease-in-out group-hover:scale-110"
        onError={(event) => {
          const image = event.currentTarget;
          if (image.src !== BRAND_PLACEHOLDER_IMAGE_URL) {
            image.removeAttribute('srcset');
            image.src = BRAND_PLACEHOLDER_IMAGE_URL;
          }
        }}
      />
      <div className="mt-1 [display:-webkit-box] overflow-hidden text-[13px] leading-[1.35] text-[#3c3c3c] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
        {brand.name}
      </div>
    </PrefetchLink>
  );
};

export default BrandCard;
