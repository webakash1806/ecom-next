import React from 'react';

import { cn } from '@/lib/utils';

import { MENU_ITEMS } from './profile.constants';
import type { Tab } from './profile.types';

interface ProfileSidebarProps {
  activeTab: Tab;
  onTabSelect: (tab: Tab) => void;
}

const ProfileSidebar: React.FC<ProfileSidebarProps> = ({ activeTab, onTabSelect }) => {
  return (
    <aside className="self-start xl:sticky xl:top-40">
      <div className="rounded-[12px] border border-[#e1e7f0] bg-white px-3 py-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:px-3.5 sm:py-4">
        <nav className="space-y-0.5">
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabSelect(item.id)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 text-left text-[0.9rem] font-medium transition-colors sm:gap-3 sm:px-3 sm:py-2 sm:text-[0.95rem]',
                activeTab === item.id
                  ? 'text-primary bg-[#f3f4f7]'
                  : 'text-[#8b919b] hover:bg-[#f7f8fb] hover:text-[#4f5968]'
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default ProfileSidebar;
