import * as React from 'react';

import { RotateCcw } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useHydrated } from '@/hooks/useHydrated';
import { cn } from '@/lib/utils';

import { Button } from './button';

interface CaptchaInputProps {
  label?: string;
  code: string;
  value: string;
  onChange: (value: string) => void;
  onRefresh: () => void;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  inputId?: string;
  className?: string;
}

export const CaptchaInput = ({
  label = 'Security Verification',
  code,
  value,
  onChange,
  onRefresh,
  error,
  disabled,
  placeholder = 'Enter captcha',
  inputId,
  className,
}: CaptchaInputProps) => {
  const generatedId = `captcha-${React.useId()}`;
  const resolvedId = inputId || generatedId;
  const hydrated = useHydrated(); // the code is random, so the server's never matches

  return (
    <div className={cn('space-y-1', className)}>
      <Label
        htmlFor={resolvedId}
        className="text-muted-foreground/70 text-[0.65rem] font-bold tracking-[0.15em] uppercase"
      >
        {label}
      </Label>
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="border-border bg-background flex w-full items-center justify-center overflow-hidden rounded-lg border-[1.5px] px-[10px] py-[7px] text-center font-mono text-sm font-bold tracking-[0.22em] whitespace-nowrap text-[#1A5A96] select-none sm:px-[12px] sm:text-base sm:tracking-[0.3em]">
          {hydrated ? code : '\u00a0'}
        </div>
        <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <Input
            id={resolvedId}
            aria-label={label}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            error={error}
            disabled={disabled}
            className="w-full"
            labelClassName="hidden"
            autoComplete="off"
          />
          <Button
            type="button"
            onClick={onRefresh}
            className="text-muted-foreground hover:text-primary border-border/40 bg-background hover:bg-muted/40 flex min-w-11 shrink-0 items-center justify-center self-start rounded-lg border-[1.5px] shadow-sm transition-all sm:min-w-12 sm:px-[12px]"
            title="Reload captcha"
            disabled={disabled}
          >
            <RotateCcw className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
