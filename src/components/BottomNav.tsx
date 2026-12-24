import React from 'react';
import { useLocation } from 'react-router-dom';

import { Heart, Home, Search, ShoppingBag, User } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import { getAuthPath } from '@/helpers/auth.helpers';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { useCartQuery } from '@/hooks/useCart.hooks';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';

const BottomNav: React.FC = () => {
  const location = useLocation();
  const user = useAppSelector(selectUser);
  const cartQuery = useCartQuery(Boolean(user));
  const currentPath = location.pathname;
  const cartItemCount = cartQuery.data?.itemCount ?? 0;
  const cartBadgeLabel = cartItemCount > 99 ? '99+' : String(cartItemCount);

  const navItems = [
    { label: 'Home', icon: Home, to: '/' },
    { label: 'Product', icon: Search, to: SHOP_PATH },
    { label: 'Wishlist', icon: Heart, to: '/profile?tab=wishlist' },
    { label: 'Cart', icon: ShoppingBag, to: '/cart', badge: cartItemCount },
    {
      label: 'Account',
      icon: User,
      to: user ? '/profile' : getAuthPath('login', `${location.pathname}${location.search}`),
    },
  ];

  return (
    <nav className="bg-background border-border pb-safe-area-inset-bottom fixed right-0 bottom-0 left-0 z-50 border-t px-2 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] md:hidden">
      <div className="flex h-16 items-center justify-around">
        {navItems.map((item) => {
          const isActive =
            currentPath === item.to ||
            (item.to.includes('tab=wishlist') && location.search.includes('tab=wishlist'));

          return (
            <PrefetchLink
              key={item.label}
              to={item.to}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center transition-colors duration-200 ${
                isActive ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <div className="relative">
                <item.icon size={22} className={isActive ? 'stroke-[2.5px]' : 'stroke-[1.8px]'} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="bg-secondary text-secondary-foreground border-background absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full border text-[10px] font-bold">
                    {item.label === 'Cart' ? cartBadgeLabel : item.badge}
                  </span>
                )}
              </div>
              <span className={`mt-1 text-[10px] font-medium ${isActive ? 'font-bold' : ''}`}>
                {item.label}
              </span>
            </PrefetchLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
