import type React from 'react';

import { Info } from 'lucide-react';

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

import {
  AUTH_LABEL_CLASSNAME,
  AUTH_SELECT_TRIGGER_CLASSNAME,
  AUTH_TEXTAREA_CLASSNAME,
} from './profile.constants';
import type { AddressNotice, SimplePanelRow } from './profile.types';

export const PanelShell: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  return (
    <section className="overflow-hidden rounded-[12px] border border-[#e1e7f0] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:px-4 sm:py-5 md:px-5 md:py-5">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-md leading-none font-semibold text-[#2f343d] sm:text-lg md:text-xl">
          {title}
        </h1>
      </div>

      <div className="mt-4 sm:mt-5">{children}</div>
    </section>
  );
};

export const SimpleRow: React.FC<SimplePanelRow> = ({ title, detail, status }) => {
  return (
    <div className="rounded-[10px] border border-[#e6edf4] bg-white px-3.5 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[0.95rem] font-semibold text-[#303642]">{title}</h3>
          <p className="mt-1 text-[0.88rem] text-[#7e8795]">{detail}</p>
        </div>
        {status && (
          <span className="rounded-full border border-[#dbe5ee] bg-[#f7f9fc] px-3 py-1 text-xs font-medium text-[#677384]">
            {status}
          </span>
        )}
      </div>
    </div>
  );
};

export const NoticeBanner: React.FC<AddressNotice> = ({ tone, message }) => {
  return (
    <div
      className={cn(
        'rounded-[10px] border px-3.5 py-3 text-[0.88rem] font-medium',
        tone === 'success' && 'border-[#b9e7c8] bg-[#eefbf2] text-[#166534]',
        tone === 'error' && 'border-[#f2c2c6] bg-[#fff5f5] text-[#b42318]',
        tone === 'info' && 'border-[#d7e5f5] bg-[#f5f9ff] text-[#24548b]'
      )}
    >
      {message}
    </div>
  );
};

export const ProfileSelect: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  error?: string;
}> = ({ label, value, onChange, options, error }) => {
  return (
    <div className="w-full space-y-1.5 text-left">
      <Label className={cn(AUTH_LABEL_CLASSNAME, error && 'text-destructive')}>{label}</Label>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger
          aria-invalid={error ? 'true' : undefined}
          className={AUTH_SELECT_TRIGGER_CLASSNAME}
        >
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
          <Info className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
    </div>
  );
};

export const ProfileTextarea: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  error?: string;
}> = ({ label, value, onChange, placeholder, error }) => {
  return (
    <div className="w-full space-y-1.5 text-left">
      <Label className={cn(AUTH_LABEL_CLASSNAME, error && 'text-destructive')}>{label}</Label>
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? 'true' : undefined}
        placeholder={placeholder}
        className={AUTH_TEXTAREA_CLASSNAME}
      />
      {error && (
        <p className="text-destructive font-outfit mt-1 flex items-center gap-1 text-xs font-semibold">
          <Info className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
    </div>
  );
};

export const AvatarGraphic: React.FC = () => {
  return (
    <div className="relative mx-auto h-[85px] w-[85px] sm:h-[90px] sm:w-[90px]">
      <div className="flex h-full w-full items-center justify-center rounded-full bg-[#e4e8f1]">
        <div className="relative h-[45px] w-[45px] sm:h-[50px] sm:w-[50px] md:h-[55px] md:w-[55px]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-full w-full"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
      </div>
      {/* <button
        type="button"
        aria-label="Upload profile image"
        className="bg-primary absolute right-[3px] bottom-[3px] flex h-[32px] w-[32px] items-center justify-center rounded-full text-white shadow-[0_4px_12px_rgba(24,108,164,0.22)] sm:h-[34px] sm:w-[34px] md:h-[36px] md:w-[36px]"
      >
        <Camera size={14} />
      </button> */}
    </div>
  );
};
