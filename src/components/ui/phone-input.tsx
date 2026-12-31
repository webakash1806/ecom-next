import * as React from 'react';
import {
  type CountryIso2,
  PhoneInput as InternationalPhoneInput,
  type ParsedCountry,
  type PhoneInputRefType,
} from 'react-international-phone';
import 'react-international-phone/style.css';

import { type CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { Info } from 'lucide-react';

import { Label } from '@/components/ui/label';
import { COUNTRY_DIAL_CODE_BY_NAME, getCountryName } from '@/helpers/country.helpers';
import { cn } from '@/lib/utils';

// Browsers autofill tel fields as "+919876543210", "919876543210" or "09876543210".
// react-international-phone (disableCountryGuess + disableDialCodeAndPrefix) treats all of those
// digits as the national part and masks the overflow away, so "919876543210" would submit as
// +919198765432. Capture the raw value before the mask runs and re-parse it properly.
const parseRawPhone = (raw: string, iso2: string): string | null => {
  if (!raw.trim()) {
    return null;
  }

  const parsed = parsePhoneNumberFromString(raw, iso2.toUpperCase() as CountryCode);

  return parsed?.isValid() ? parsed.number : null;
};

export interface PhoneInputProps {
  label?: string;
  error?: string;
  value: string;
  onChange: (phone: string, meta: { country: ParsedCountry; inputValue: string }) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  defaultCountry?: CountryIso2;
  country?: CountryIso2;
}

const getDialCode = (iso2?: string) => COUNTRY_DIAL_CODE_BY_NAME[getCountryName(iso2) ?? ''];

const PhoneInput = React.forwardRef<PhoneInputRefType | null, PhoneInputProps>(
  (
    {
      label,
      error,
      value,
      onChange,
      placeholder = 'Enter phone number',
      required,
      disabled,
      className,
      labelClassName,
      defaultCountry = 'in',
      country,
    },
    ref
  ) => {
    const generatedId = React.useId();
    const phoneInputRef = React.useRef<PhoneInputRefType | null>(null);
    const resolvedDefaultCountry = (defaultCountry || 'in').toLowerCase() as CountryIso2;
    const resolvedCountry = country?.toLowerCase() as CountryIso2 | undefined;

    const [box, setBox] = React.useState({
      country: resolvedCountry,
      start: resolvedCountry,
      now: resolvedCountry,
      key: 0,
    });

    // `start` begins the box, `now` is the code it shows. A new code from outside starts the box again,
    // in the same render, so the old box never answers with its old code. One picked in the box itself
    // is already shown.
    if (box.country !== resolvedCountry) {
      const isShown = !resolvedCountry || getDialCode(resolvedCountry) === getDialCode(box.now);
      setBox({
        country: resolvedCountry,
        start: isShown ? box.start : resolvedCountry,
        now: isShown ? box.now : resolvedCountry,
        key: isShown ? box.key : box.key + 1,
      });
    }

    // The native listener sits on the input itself, so it runs before React's root-level change
    // handler and records what autofill/paste actually put in, ahead of the library's mask.
    const rawInputValueRef = React.useRef('');

    React.useEffect(() => {
      const inputElement = document.getElementById(generatedId) as HTMLInputElement | null;

      if (!inputElement) {
        return;
      }

      const captureRawValue = (event: Event) => {
        rawInputValueRef.current = (event.target as HTMLInputElement).value;
      };

      inputElement.addEventListener('input', captureRawValue);

      return () => inputElement.removeEventListener('input', captureRawValue);
    }, [generatedId, box.key]);

    const handleChange = React.useCallback<PhoneInputProps['onChange']>(
      (phone, meta) => {
        setBox((current) => ({ ...current, now: meta.country.iso2 }));
        onChange(parseRawPhone(rawInputValueRef.current, meta.country.iso2) ?? phone, meta);
      },
      [onChange]
    );

    React.useImperativeHandle(ref, () => phoneInputRef.current!, [box.key]);

    return (
      <div className="w-full space-y-1 text-left">
        {label && (
          <Label
            htmlFor={generatedId}
            className={cn(
              'text-muted-foreground text-xs font-semibold sm:text-[0.8rem]',
              error && 'text-destructive',
              labelClassName
            )}
          >
            {label}
            {required && <span className="text-destructive ml-1">*</span>}
          </Label>
        )}

        <div
          className="relative"
          style={
            {
              '--react-international-phone-background-color': 'white',
              '--react-international-phone-dropdown-item-background-color': 'white',
              '--react-international-phone-selected-dropdown-item-background-color': '#f1f5f9',
            } as React.CSSProperties
          }
        >
          <InternationalPhoneInput
            key={box.key}
            ref={phoneInputRef}
            defaultCountry={box.start ?? resolvedDefaultCountry}
            value={value}
            onChange={handleChange}
            disableDialCodeAndPrefix
            showDisabledDialCodeAndPrefix
            disableCountryGuess
            placeholder={placeholder}
            disabled={disabled}
            inputProps={{
              id: generatedId,
              required,
              autoComplete: 'tel-national',
            }}
            inputClassName={cn(
              '!text-foreground !flex !h-full !w-full !border-none !bg-transparent !py-0 !pr-[10px] sm:!pr-[12px] !pl-1 !text-base md:!text-[13px] !font-sans !transition-all !placeholder:text-muted-foreground/50 !focus-visible:outline-none !disabled:cursor-not-allowed !disabled:opacity-50'
            )}
            countrySelectorStyleProps={{
              buttonClassName: cn(
                '!mr-0 !border-none !bg-transparent !pl-[10px] !pr-[4px]  sm:!pr-[6px] !transition-all !focus-visible:outline-none !rounded-l-xl',
                error && '!border-destructive'
              ),
              dropdownArrowClassName: '!hidden',
              dropdownStyleProps: {
                style: {
                  border: '1px solid rgba(100,120,160,0.2)',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                  zIndex: 9999,
                },
              },
            }}
            dialCodePreviewStyleProps={{
              className:
                '!border-none !bg-transparent !px-0 !pr-1 sm:!pr-2 !text-sm !font-sans !text-foreground',
              style: {
                marginRight: 0,
              },
            }}
            className={cn(
              '!relative !flex !h-10 !w-full !items-center !rounded-[8px] !border !bg-white !shadow-[0_0_0_1px_rgb(0_0_0/0.035),0_1px_0_1px_rgb(0_0_0/0.035),0_2px_3px_rgb(0_0_0/0.025)] !transition-all md:!h-8 md:[&_.react-international-phone-dial-code-preview]:!text-[13px] [&_button]:!h-full',
              error
                ? '!border-destructive'
                : 'focus-within:!border-ring !border-black/[0.145] !border-t-black/[0.13] !border-b-black/[0.17]',
              className
            )}
          />
        </div>

        {error && (
          <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
            <Info className="h-3.5 w-3.5" />
            {error}
          </p>
        )}
      </div>
    );
  }
);
PhoneInput.displayName = 'PhoneInput';

export { PhoneInput };
