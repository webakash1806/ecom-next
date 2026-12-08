import type { FormEvent } from 'react';

import { Search } from 'lucide-react';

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
            <input
              type="text"
              value={searchValue}
              placeholder="Search Categories"
              className="h-10 min-w-0 flex-1 rounded-l-[10px] rounded-r-none border border-[#d5e5f1] bg-white px-3 text-sm text-[#3c3c3c] ring-0 outline-none placeholder:text-[#7f8fa4] focus:border-[#185c98]"
              onChange={(event) => onSearchValueChange(event.target.value)}
            />
            <button
              type="submit"
              className="inline-flex h-10 w-11 items-center justify-center rounded-l-none rounded-r-[10px] border border-[#185c98] bg-[#185c98] text-white transition-colors hover:bg-[#155183]"
              aria-label="Search categories"
            >
              <Search size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CategoriesHero;
