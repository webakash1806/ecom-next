import type { FormEvent } from 'react';

import { Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { CATEGORIES_BANNER_BG_IMAGE_URL } from './categories.constants';

type CategoriesHeroProps = {
  searchValue: string;
  onSearchValueChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const CategoriesHero = ({
  searchValue,
  onSearchValueChange,
  onSearchSubmit,
}: CategoriesHeroProps) => {
  return (
    <div
      className="my-4 rounded-[10px] bg-[#F3FAFD] bg-right-top bg-no-repeat p-3 sm:p-4"
      style={{ backgroundImage: `url(${CATEGORIES_BANNER_BG_IMAGE_URL})` }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1 text-[#185c98]">
          <h1 className="text-xl font-bold text-[#185c98] uppercase sm:text-2xl">Categories</h1>
          <p className="text-sm font-semibold text-[#185c98]">
            Find your favourite categories and products
          </p>
        </div>

        <form
          onSubmit={onSearchSubmit}
          className="w-full max-w-[340px] md:w-auto md:min-w-[320px]"
          role="search"
          aria-label="Search categories"
        >
          <div className="flex">
            <Input
              type="text"
              value={searchValue}
              placeholder="Search Categories"
              className="rounded-r-none"
              onChange={(event) => onSearchValueChange(event.target.value)}
            />
            <Button
              type="submit"
              className="h-auto rounded-l-none px-3.5 md:h-auto"
              aria-label="Search categories"
            >
              <Search size={18} />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoriesHero;
