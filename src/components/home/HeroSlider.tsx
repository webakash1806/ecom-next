import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { A11y, Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import type { PublicBanner } from '@/types/banner.types';

import HeroImage from './HeroImage';
import './hero-carousel.css';

/** The moving banner. HeroCarousel shows the first picture and loads this after the page. */
const HeroSlider = ({ banners }: { banners: PublicBanner[] }) => {
  return (
    <>
      <Swiper
        modules={[Autoplay, Navigation, Pagination, A11y]}
        slidesPerView={1}
        speed={700}
        loop
        navigation={{
          prevEl: '.hero-nav-prev',
          nextEl: '.hero-nav-next',
          disabledClass: 'hero-nav-disabled',
        }}
        pagination={{ clickable: true, dynamicBullets: true }}
        autoplay={{ delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true }}
        className="hero-swiper w-full overflow-hidden rounded-sm bg-white shadow-md sm:rounded-md"
      >
        {banners.map((banner, index) => (
          <SwiperSlide key={banner.id}>
            <HeroImage banner={banner} index={index} />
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
    </>
  );
};

export default HeroSlider;
