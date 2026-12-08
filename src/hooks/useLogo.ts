import { useEffect, useState } from 'react';

import { useAppSelector } from '@/store/hooks';
import { selectTheme } from '@/store/slices/uiSlice';
const logo = '/assets/logo.png';

const LOGOS = {
  light: logo,
  dark: logo,
} as const;

export const useLogo = () => {
  const theme = useAppSelector(selectTheme);
  const [currentLogo, setCurrentLogo] = useState<string>(LOGOS.light);

  useEffect(() => {
    const applyLogo = () => {
      if (theme === 'dark') {
        setCurrentLogo(LOGOS.dark);
        return;
      }

      if (theme === 'light') {
        setCurrentLogo(LOGOS.light);
        return;
      }

      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setCurrentLogo(isDark ? LOGOS.dark : LOGOS.light);
    };

    applyLogo();
  }, [theme]);

  return currentLogo;
};
