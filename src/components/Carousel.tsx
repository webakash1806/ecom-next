import {
  Children,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@/lib/utils';

interface CarouselProps {
  children: ReactNode;
  /** Slides in view and the space between them, for example "[--slides:2] [--gap:10px]". */
  className?: string;
  prevLabel: string;
  nextLabel: string;
  arrowClassName: string;
  arrowSize?: number;
  arrowStrokeWidth?: number;
}

const DRAG_START_PX = 5;

/**
 * A row of slides the browser scrolls itself (see .carousel in index.css), so it has the right
 * size before any code runs and costs almost nothing to start. Adds arrows and mouse dragging.
 */
const Carousel = ({
  children,
  className,
  prevLabel,
  nextLabel,
  arrowClassName,
  arrowSize = 16,
  arrowStrokeWidth,
}: CarouselProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | undefined>(undefined);
  const dragRef = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const slides = Children.toArray(children);

  /** Once the row stands still, the next arrow click counts from where it is. */
  const settle = () => {
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      targetRef.current = null;
      if (!dragRef.current) trackRef.current?.style.removeProperty('scroll-snap-type');
    }, 150);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const start = track.scrollLeft <= 2;
      const end = track.scrollLeft >= max - 2;
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    const onScroll = () => {
      update();
      settle();
    };
    // Runs once right away, after the browser has done its layout, and again on every resize.
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', onScroll);
      window.clearTimeout(settleTimerRef.current);
    };
  }, [slides.length]);

  const getStep = (track: HTMLElement) => {
    const [first, second] = Array.from(track.children) as HTMLElement[];
    return second ? second.offsetLeft - first.offsetLeft : track.clientWidth;
  };

  const glideTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const step = getStep(track);
    const last = Math.ceil((track.scrollWidth - track.clientWidth) / step);
    targetRef.current = Math.min(Math.max(index, 0), last);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: targetRef.current * step, behavior: calm ? 'auto' : 'smooth' });
    settle();
  };

  const move = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const position = track.scrollLeft / getStep(track);
    // The row can rest between two slides at its end; going back then shows the nearer one.
    const from = targetRef.current ?? (direction > 0 ? Math.floor(position + 0.1) : Math.ceil(position - 0.1));
    glideTo(from + direction);
  };

  // Touch and trackpads scroll the row by themselves; this is only for a mouse.
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    dragRef.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const track = event.currentTarget;
    const distance = event.clientX - drag.x;
    if (!drag.moved) {
      if (event.buttons === 0) dragRef.current = null; // released outside the row
      if (event.buttons === 0 || Math.abs(distance) < DRAG_START_PX) return;
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
      track.style.scrollSnapType = 'none';
    }
    track.scrollLeft = drag.left - distance;
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag?.moved) {
      dragRef.current = null;
      return;
    }
    const track = event.currentTarget;
    const position = track.scrollLeft / getStep(track);
    glideTo(track.scrollLeft > drag.left ? Math.ceil(position - 0.1) : Math.floor(position + 0.1));
    // Cleared after the click that follows, which must not open the slide.
    window.setTimeout(() => {
      dragRef.current = null;
    }, 0);
  };

  const handleClickCapture = (event: MouseEvent) => {
    if (!dragRef.current?.moved) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const arrowClasses = cn(
    'absolute top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full border shadow-sm transition disabled:cursor-not-allowed disabled:opacity-40',
    arrowClassName
  );

  return (
    <div className="relative w-full min-w-0">
      <div
        ref={trackRef}
        className={cn('carousel', className)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClickCapture={handleClickCapture}
        onDragStart={(event) => event.preventDefault()}
      >
        {/* Keyed by place: when slides change order the browser would scroll after the moved one. */}
        {slides.map((slide, index) => (
          <div key={index}>{slide}</div>
        ))}
      </div>

      {edges.start && edges.end ? null : (
        <>
          <button
            type="button"
            aria-label={prevLabel}
            disabled={edges.start}
            onClick={() => move(-1)}
            className={cn(arrowClasses, 'left-2')}
          >
            <ChevronLeft size={arrowSize} strokeWidth={arrowStrokeWidth} />
          </button>
          <button
            type="button"
            aria-label={nextLabel}
            disabled={edges.end}
            onClick={() => move(1)}
            className={cn(arrowClasses, 'right-2')}
          >
            <ChevronRight size={arrowSize} strokeWidth={arrowStrokeWidth} />
          </button>
        </>
      )}
    </div>
  );
};

export default Carousel;
