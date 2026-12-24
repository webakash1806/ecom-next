import * as React from 'react';

import { AlertTriangle, Eye, EyeOff, Info, Loader2, Lock, Mail, Phone, User } from 'lucide-react';

import { Label } from '@/components/ui/label';
import { normalizeEmailInput } from '@/helpers/contact.helpers';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  showIcon?: boolean;
  labelClassName?: string;
  isLoading?: boolean;
  suffix?: React.ReactNode;
  nativeRequired?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      label,
      error,
      startIcon,
      endIcon,
      showIcon = false,
      required,
      nativeRequired = false,
      id,
      labelClassName,
      isLoading,
      disabled,
      suffix,
      onChange,
      ...props
    },
    ref
  ) => {
    // Generate a random ID if none is provided and a label is present, to ensure accessibility
    const generatedId = React.useId();
    const inputId = id || generatedId;

    const [showPassword, setShowPassword] = React.useState(false);
    const isPassword = type === 'password';
    const isEmail = type === 'email' || (props.name && props.name.toLowerCase().includes('email'));
    const isTel = type === 'tel' || (props.name && props.name.toLowerCase().includes('phone'));
    // Heuristic: Check if name prop implies a name field or user field
    const isName =
      props.name === 'name' ||
      props.name === 'fullName' ||
      (props.name && props.name.toLowerCase().includes('name')) ||
      (props.name && props.name.toLowerCase().includes('user'));

    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    const togglePasswordVisibility = () => setShowPassword(!showPassword);
    const isInvalid =
      Boolean(error) || props['aria-invalid'] === true || props['aria-invalid'] === 'true';

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (type === 'email') {
        const normalizedValue = normalizeEmailInput(event.currentTarget.value);

        if (event.currentTarget.value !== normalizedValue) {
          event.currentTarget.value = normalizedValue;
        }
      }

      onChange?.(event);
    };

    const autoStartIcon = showIcon ? (
      isPassword ? (
        <Lock className="h-4 w-4" />
      ) : isEmail ? (
        <Mail className="h-4 w-4" />
      ) : isTel ? (
        <Phone className="h-4 w-4" />
      ) : isName ? (
        <User className="h-4 w-4" />
      ) : null
    ) : null;

    const finalStartIcon = startIcon || autoStartIcon;

    // Determine end icon: Loading > Error > Manual EndIcon
    const finalEndIcon = isLoading ? (
      <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
    ) : error ? (
      <AlertTriangle className="text-destructive h-5 w-5 shrink-0" />
    ) : (
      endIcon
    );

    return (
      <div className="w-full space-y-1 text-left">
        {label && (
          <Label
            htmlFor={inputId}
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

        <div className="relative">
          {finalStartIcon && (
            <div className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2">
              {finalStartIcon}
            </div>
          )}

          <input
            id={inputId}
            type={inputType}
            className={cn(
              'border-border bg-background md:text-md placeholder:text-muted-foreground/50 flex w-full rounded-lg border-[1.5px] py-[8px] font-sans text-sm transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
              isInvalid
                ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30'
                : 'focus-visible:border-ring focus-visible:ring-ring/50',
              finalStartIcon ? 'pl-11' : 'pl-[10px] sm:pl-[12px]',
              finalEndIcon || isPassword || suffix ? 'pr-11' : 'pr-[10px] sm:pr-[12px]',
              className
            )}
            ref={ref}
            required={nativeRequired}
            aria-required={required || nativeRequired || undefined}
            aria-invalid={isInvalid || undefined}
            disabled={disabled || isLoading}
            {...props}
            autoCapitalize={type === 'email' ? 'none' : props.autoCapitalize}
            inputMode={type === 'email' ? 'email' : props.inputMode}
            onChange={handleInputChange}
          />

          {!isPassword && finalEndIcon && !suffix && (
            <div className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">
              {finalEndIcon}
            </div>
          )}

          {suffix && !isPassword && (
            <div className="absolute top-1/2 right-4 flex -translate-y-1/2 items-center justify-center">
              {suffix}
            </div>
          )}

          {isPassword && (
            <div className="text-muted-foreground absolute top-1/2 right-4 flex -translate-y-1/2 items-center gap-2">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : error ? (
                <AlertTriangle className="text-destructive h-5 w-5 shrink-0" />
              ) : null}
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={togglePasswordVisibility}
                className="hover:text-foreground transition-colors focus:outline-none"
                tabIndex={-1}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </button>
            </div>
          )}
        </div>

        {error && (
          <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
            <Info className="h-3 w-3" />
            {error}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
