/**
 * The admin's look for boxes and dropdowns. Input, Textarea, Select and CountrySelect use it; so
 * does the rare box that cannot be one of those.
 * On phones the boxes are taller and the text is 16px: easier to tap, and iPhones do not zoom in.
 */
export const TEXTAREA_LOOK =
  'w-full rounded-[8px] border border-black/[0.145] border-t-black/[0.13] border-b-black/[0.17] bg-white px-3 text-base text-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.035),0_1px_0_1px_rgb(0_0_0/0.035),0_2px_3px_rgb(0_0_0/0.025)] transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-[13px]';

export const BOX_LOOK = `${TEXTAREA_LOOK} h-10 min-w-0 md:h-8`;

export const LIST_LOOK =
  'rounded-[8px] border border-black/[0.08] shadow-[0_8px_16px_-4px_rgb(26_26_26/0.22),0_0_0_1px_rgb(0_0_0/0.02)]';

export const LIST_ITEM_LOOK =
  'rounded-[6px] px-2 py-2 text-sm focus:bg-muted focus:text-foreground md:py-1.5 md:text-[13px]';
