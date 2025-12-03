'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import '../i18n/config';

export const LanguageProvider = ({ children }: { children: React.ReactNode }) => {
  const { i18n } = useTranslation();

  useEffect(() => {
    // Keep layout LTR but set text direction for Farsi
    document.documentElement.dir = 'ltr';
    document.documentElement.lang = i18n.language;

    // Add language class for text direction styling
    if (i18n.language === 'fa') {
      document.documentElement.classList.add('lang-fa');
      document.documentElement.classList.remove('lang-en');
    } else {
      document.documentElement.classList.add('lang-en');
      document.documentElement.classList.remove('lang-fa');
    }
  }, [i18n.language]);

  return <>{children}</>;
};
