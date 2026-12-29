import { LocaleSwitcher } from '@weglot/translate-react/react';
import { apiLocales, sourceLocale } from '@weglot/translate-react/virtual/config';

export function LanguageSwitcher() {
  const targetLocales = Object.keys(apiLocales);
  if (targetLocales.length === 0) return null;

  const locales = [sourceLocale, ...targetLocales].map((code) => ({
    code,
    label: new Intl.DisplayNames([code], { type: 'language' }).of(code) || code,
  }));

  return <LocaleSwitcher locales={locales} className="lang-switcher" />;
}
