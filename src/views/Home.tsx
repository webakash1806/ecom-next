'use client';

import { lazyPart } from '@/lib/lazy';

import CategoryBannerStrip from '@/components/home/CategoryBannerStrip';
import DeferredHomeSection from '@/components/home/DeferredHomeSection';
import HeroCarousel from '@/components/home/HeroCarousel';
import HomeMarquee from '@/components/home/HomeMarquee';
import PrintersSection from '@/components/home/PrintersSection';
import { useBannersQuery } from '@/hooks/useCatalog.hooks';
import { useGetMarqueeTextsQuery } from '@/store/api/settingsApi';
import {
  CATEGORY_BANNER_TYPE_SLUG,
  HERO_BANNER_TYPE_SLUG,
  type HomeServerData,
} from '@/types/banner.types';

const BrandsSection = lazyPart(() => import('@/components/home/BrandsSection'));
const CategoriesSection = lazyPart(() => import('@/components/home/CategoriesSection'));
const PrinterConsumablesSection = lazyPart(() => import('@/components/home/PrinterConsumablesSection'));
const PrinterSparesSection = lazyPart(() => import('@/components/home/PrinterSparesSection'));
const ProjectorsSection = lazyPart(() => import('@/components/home/ProjectorsSection'));
const DealOfTheDaySection = lazyPart(() => import('@/components/home/DealOfTheDaySection'));
const DeferredDocumentScannersSection = lazyPart(
  () => import('@/components/home/DocumentScannersSection')
);
const BestSellingsSection = lazyPart(() => import('@/components/home/BestSellingsSection'));

interface HomeProps {
  serverData?: HomeServerData;
}

const Home = ({ serverData }: HomeProps) => {
  const heroBannersQuery = useBannersQuery(HERO_BANNER_TYPE_SLUG, !serverData?.hero);
  const categoryBannersQuery = useBannersQuery(
    CATEGORY_BANNER_TYPE_SLUG,
    !serverData?.categoryBanners
  );
  const marqueeTextsQuery = useGetMarqueeTextsQuery(undefined, {
    skip: Boolean(serverData?.marqueeTexts),
  });
  const heroBanners = serverData?.hero ?? heroBannersQuery.data?.results ?? [];
  const isHeroBannersLoading =
    (heroBannersQuery.isLoading || heroBannersQuery.isFetching) && !heroBannersQuery.data;
  const isCategoryBannersLoading =
    (categoryBannersQuery.isLoading || categoryBannersQuery.isFetching) &&
    !categoryBannersQuery.data;
  const categoryBanners =
    serverData?.categoryBanners ?? categoryBannersQuery.data?.results ?? [];

  return (
    <>
      <h1 className="sr-only">Printers, Ink, Toner &amp; Printer Spares</h1>
      <HeroCarousel banners={heroBanners} isLoading={isHeroBannersLoading} />
      <div className="max-w-8xl mx-auto flex w-full flex-col gap-4 px-1 pb-4 sm:px-2 md:gap-5 md:px-3 md:pb-5 lg:px-3">
        <HomeMarquee
          marqueeTexts={serverData?.marqueeTexts ?? marqueeTextsQuery.data?.marqueeTexts ?? []}
        />
        <div className="w-full">
          <CategoryBannerStrip banners={categoryBanners} isLoading={isCategoryBannersLoading} />
        </div>
        <div className="mx-auto flex w-full flex-col gap-4 md:gap-5">
          <PrintersSection serverPage={serverData?.printers} />
          <DeferredHomeSection
            component={BrandsSection}
            placeholderHeightClassName="min-h-[16rem]"
          />
          <DeferredHomeSection
            component={PrinterConsumablesSection}
            placeholderHeightClassName="min-h-[32rem]"
          />
          <DeferredHomeSection
            component={CategoriesSection}
            placeholderHeightClassName="min-h-[18rem]"
          />
          <DeferredHomeSection
            component={PrinterSparesSection}
            placeholderHeightClassName="min-h-[32rem]"
          />
          <DeferredHomeSection
            component={BestSellingsSection}
            placeholderHeightClassName="min-h-[24rem]"
          />
          <DeferredHomeSection
            component={ProjectorsSection}
            placeholderHeightClassName="min-h-[32rem]"
          />
          <DeferredHomeSection
            component={DealOfTheDaySection}
            placeholderHeightClassName="min-h-[18rem]"
          />
          <DeferredHomeSection
            component={DeferredDocumentScannersSection}
            placeholderHeightClassName="min-h-[32rem]"
          />
        </div>
      </div>
    </>
  );
};

export default Home;
