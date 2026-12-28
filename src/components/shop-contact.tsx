'use client';

import { createContext, useContext } from 'react';

/** The shop's email and numbers from the admin's Company Details; '' hides one. */
export type ShopContact = { email: string; whatsapp: string; phone: string };

export const ShopContactContext = createContext<ShopContact>({ email: '', whatsapp: '', phone: '' });

export type SocialName = 'facebook' | 'instagram' | 'x' | 'youtube' | 'linkedin';

/** The shop's social pages from the admin's Company Details; only the filled-in ones are shown. */
export type SocialLinks = Partial<Record<SocialName, string>>;

export const SocialLinksContext = createContext<SocialLinks>({});

/** "+917009902737" as "+91 7009902737". */
export const showNumber = (value: string) => value.replace(/^\+91(?=\d{10}$)/, '+91 ');

/** The line under every box that asks for a login or verification code. */
export const CodeHelp = () => {
  const { phone, whatsapp } = useContext(ShopContactContext);
  const number = phone || whatsapp;
  return number ? (
    <p className="text-muted-foreground text-xs font-medium">
      Not receiving the code? Contact: {showNumber(number)}
    </p>
  ) : null;
};
