import { type ComponentProps, useRef } from 'react';
import { Link } from 'react-router-dom';

import { prefetchRouteByHref } from '@/routing/route-modules';

type PrefetchLinkProps = ComponentProps<typeof Link>;

const PrefetchLink = ({
  onFocus,
  onMouseEnter,
  onPointerDown,
  onTouchStart,
  to,
  ...props
}: PrefetchLinkProps) => {
  const hasPrefetchedRef = useRef(false);

  const prefetch = () => {
    if (hasPrefetchedRef.current) {
      return;
    }

    if (typeof to !== 'string') {
      return;
    }

    hasPrefetchedRef.current = true;
    void prefetchRouteByHref(to);
  };

  return (
    <Link
      to={to}
      onMouseEnter={(event) => {
        prefetch();
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        prefetch();
        onFocus?.(event);
      }}
      onPointerDown={(event) => {
        prefetch();
        onPointerDown?.(event);
      }}
      onTouchStart={(event) => {
        prefetch();
        onTouchStart?.(event);
      }}
      {...props}
    />
  );
};

export default PrefetchLink;
