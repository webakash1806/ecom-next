import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { A11y, Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import type { PublicBanner } from '@/types/banner.types';

import './hero-carousel.css';

interface HeroCarouselProps {
  banners?: PublicBanner[];
  isLoading?: boolean;
}

const HeroCarousel = ({ banners = [], isLoading = false }: HeroCarouselProps) => {
  const slides = banners.map((banner, index) => ({
    id: `banner-${banner.id}`,
    imageUrl: banner.imageUrl,
    imageSrcSet: banner.imageSrcSet,
    alt: `Homepage banner ${index + 1}`,
  }));

  if (isLoading || slides.length === 0) {
    return (
      <section className="bg-muted/40 max-w-8xl relative mx-auto w-full p-1 sm:p-2 md:p-3 lg:p-3">
        <div className="aspect-[1200/300] w-full animate-pulse overflow-hidden rounded-sm bg-slate-200 shadow-md sm:rounded-md" />
      </section>
    );
  }

  return (
    <section className="bg-muted/40 max-w-8xl relative mx-auto w-full p-1 sm:p-2 md:p-3 lg:p-3">
      <Swiper
        modules={[Autoplay, Navigation, Pagination, A11y]}
        slidesPerView={1}
        speed={700}
        loop={slides.length > 1}
        navigation={{
          prevEl: '.hero-nav-prev',
          nextEl: '.hero-nav-next',
          disabledClass: 'hero-nav-disabled',
        }}
        pagination={{ clickable: true, dynamicBullets: true }}
        autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
        className="hero-swiper w-full overflow-hidden rounded-sm bg-white shadow-md sm:rounded-md"
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.id}>
            <div className="block aspect-[1200/300] w-full overflow-hidden">
              <img
                sizes="100vw"
                srcSet={slide.imageSrcSet ?? undefined}
                src={slide.imageUrl}
                alt={slide.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding="async"
                className="block h-full w-full object-cover"
              />
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      <button
        type="button"
        aria-label="Previous slide"
        className="hero-nav-prev absolute top-1/2 left-4 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#1f5f9f] shadow-[0_8px_24px_rgba(15,23,42,0.22)] ring-1 ring-[#1f5f9f]/25 transition hover:scale-[1.03] hover:bg-[#1f5f9f] hover:text-white focus-visible:ring-2 focus-visible:ring-[#1f5f9f]/45 focus-visible:outline-none active:scale-[0.97] md:flex"
      >
        <ChevronLeft size={20} strokeWidth={2.6} />
      </button>

      <button
        type="button"
        aria-label="Next slide"
        className="hero-nav-next absolute top-1/2 right-4 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-[#1f5f9f] shadow-[0_8px_24px_rgba(15,23,42,0.22)] ring-1 ring-[#1f5f9f]/25 transition hover:scale-[1.03] hover:bg-[#1f5f9f] hover:text-white focus-visible:ring-2 focus-visible:ring-[#1f5f9f]/45 focus-visible:outline-none active:scale-[0.97] md:flex"
      >
        <ChevronRight size={20} strokeWidth={2.6} />
      </button>
    </section>
  );
};

export default HeroCarousel;
