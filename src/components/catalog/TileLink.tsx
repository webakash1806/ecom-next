import PrefetchLink from '@/components/PrefetchLink';

import TilePicture from './TilePicture';
import type { Tile } from './tile-groups';

/** A category or brand: its picture, name and how much there is. */
const TileLink = ({ tile }: { tile: Tile }) => (
  <PrefetchLink
    to={tile.to}
    className="group flex h-full flex-col items-center rounded-[8px] text-center outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
  >
    <TilePicture
      pictures={[tile]}
      initials={tile.initials}
      sizes="96px"
      className="w-full max-w-24 transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
    />
    <span className="mt-2 text-xs leading-4 font-medium text-pretty break-words text-foreground group-hover:text-primary lg:text-sm lg:leading-5">
      {tile.name}
    </span>
    {tile.productCount > 0 ? (
      <span className="mt-0.5 text-xs leading-4 text-muted-foreground tabular-nums">
        {tile.productCount.toLocaleString('en-IN')}{' '}
        {tile.productCount === 1 ? 'item' : 'items'}
      </span>
    ) : null}
  </PrefetchLink>
);

export default TileLink;
