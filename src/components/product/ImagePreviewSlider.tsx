import 'swiper/css';
import 'swiper/css/navigation';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

export interface ImagePreviewSliderProps {
  images: { id: number | string; url: string; srcSet?: string | null; altText?: string | null }[];
  initialSlide: number;
  productName: string;
}

/** Full-screen product pictures. Loaded when the buyer opens them. */
const ImagePreviewSlider = ({ images, initialSlide, productName }: ImagePreviewSliderProps) => (
  <Swiper modules={[Navigation]} navigation className="h-full" initialSlide={initialSlide}>
    {images.map((image, index) => (
      <SwiperSlide key={`${image.id}-${index}`}>
        <div className="flex h-full w-full items-center justify-center overflow-hidden">
          <img
            sizes="100vw"
            srcSet={image.srcSet ?? undefined}
            src={image.url}
            alt={image.altText ?? `${productName} ${index + 1}`}
            className="h-full w-full object-contain"
          />
        </div>
      </SwiperSlide>
    ))}
  </Swiper>
);

export default ImagePreviewSlider;
