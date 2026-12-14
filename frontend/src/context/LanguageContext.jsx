import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  COLOR_AR,
  GOV_AR,
  SIZE_AR,
  STATUS_AR,
  translations,
} from '../i18n/translations';

const LanguageContext = createContext(null);
const LANG_STORAGE_KEY = 'warmnest_lang';

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const isRtl = lang === 'ar';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = translations[lang]?.siteTitle || translations.en.siteTitle;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang, isRtl]);

  const setLang = useCallback((nextLang) => {
    setLangState(nextLang === 'ar' ? 'ar' : 'en');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const t = useCallback(
    (key, vars = {}) => {
      const dict = translations[lang] || translations.en;
      let str = dict[key] ?? translations.en[key] ?? key;
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
      return str;
    },
    [lang]
  );

  const loc = useCallback(
    (obj, field) => {
      if (!obj) return '';
      if (lang === 'ar') {
        const arVal = obj[`${field}_ar`];
        if (arVal && String(arVal).trim() !== '') return arVal;
      }
      return obj[field] ?? '';
    },
    [lang]
  );

  const formatPrice = useCallback(
    (amount) => {
      const num = Number(amount || 0);
      const formatted = num.toLocaleString(lang === 'ar' ? 'en-EG' : 'en-EG', {
        maximumFractionDigits: 0,
      });
      return `${formatted} ${lang === 'ar' ? 'ج.م' : 'EGP'}`;
    },
    [lang]
  );

  const translateGov = useCallback(
    (gov) => (lang === 'ar' ? GOV_AR[gov] || gov : gov),
    [lang]
  );

  const translateStatus = useCallback(
    (status) => (lang === 'ar' ? STATUS_AR[status] || status : status),
    [lang]
  );

  const translateColor = useCallback(
    (color) => (lang === 'ar' ? COLOR_AR[color] || color : color),
    [lang]
  );

  const translateSize = useCallback(
    (size) => (lang === 'ar' ? SIZE_AR[size] || size : size),
    [lang]
  );

  const value = useMemo(
    () => ({
      lang,
      isRtl,
      setLang,
      toggleLang,
      t,
      loc,
      formatPrice,
      translateGov,
      translateStatus,
      translateColor,
      translateSize,
    }),
    [
      lang,
      isRtl,
      setLang,
      toggleLang,
      t,
      loc,
      formatPrice,
      translateGov,
      translateStatus,
      translateColor,
      translateSize,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
