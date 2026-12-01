import { useId, type CSSProperties } from 'react';
import { ChevronDownIcon } from '@navikt/aksel-icons';
import { Button } from '../Button';
import { Dropdown } from '../Dropdown';
import type { Language, useLanguageOptional } from '../../context/LanguageContext';

type LanguageContext = ReturnType<typeof useLanguageOptional>;

const LANGUAGES: { code: Language; label: string; lang: string }[] = [
  { code: 'NO', label: 'Norsk (NO)', lang: 'no' },
  { code: 'EN', label: 'English (EN)', lang: 'en' },
];

/** Header-internal: used in the extension bar and in the menu. */
export function LanguageSwitch({
  context: { language, setLanguage, t },
  theme,
  placement,
  hrefs,
  enhanced,
}: {
  context: LanguageContext;
  theme: 'light' | 'dark';
  placement: 'bottom-start' | 'bottom-end';
  hrefs?: Partial<Record<Language, string>>;
  enhanced: boolean;
}) {
  const id = useId();
  // Must stay unique and identical on server and client.
  const anchor = `--rk-header-language-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className="rk-header__language-switch" style={{ '--rk-header-language-anchor': anchor } as CSSProperties}>
      <span className="rk-header__language-label">{t('header.language')}</span>
      <Button className="rk-header__language-link" popovertarget={id} aria-label={t('header.selectLanguage')}>
        {language} <ChevronDownIcon aria-hidden />
      </Button>
      <Dropdown
        id={id}
        data-color-scheme={theme}
        placement={placement}
        // Before hydration the browser light-dismisses an auto popover (Escape, click outside); Digdir does it after.
        popover={enhanced ? 'manual' : 'auto'}
      >
        <Dropdown.List>
          {LANGUAGES.map(({ code, label, lang }) => (
            <Dropdown.Item key={code}>
              {hrefs?.[code] ? (
                <Dropdown.Button asChild>
                  <a
                    href={hrefs[code]}
                    hrefLang={lang}
                    lang={lang}
                    aria-current={code === language ? 'true' : undefined}
                    onClick={() => setLanguage(code)}
                  >
                    {label}
                  </a>
                </Dropdown.Button>
              ) : (
                <Dropdown.Button onClick={() => setLanguage(code)}>{label}</Dropdown.Button>
              )}
            </Dropdown.Item>
          ))}
        </Dropdown.List>
      </Dropdown>
    </div>
  );
}
