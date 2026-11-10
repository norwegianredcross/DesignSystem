import { useId, type CSSProperties } from 'react';
import { ChevronDownIcon } from '@navikt/aksel-icons';
import { Dropdown } from '../Dropdown';
import type { Language, useLanguageOptional } from '../../context/LanguageContext';

type LanguageContext = ReturnType<typeof useLanguageOptional>;

const LANGUAGES: { code: Language; label: string; lang: string }[] = [
  { code: 'NO', label: 'Norsk (NO)', lang: 'no' },
  { code: 'EN', label: 'English (EN)', lang: 'en' },
];

/**
 * Header-internal molecule (not exported from the package). Header shows the
 * language switch in two places, the extension bar and the menu, which used to
 * be two hand-copied blocks of the same markup. Only the dropdown placement
 * differs between them.
 *
 * With `hrefs`, each language is a real link to that language's version of
 * the site, so the switch works without JavaScript: the dropdown opens through
 * the native popovertarget attribute, and the link navigates. The context's
 * setLanguage still runs on click, for apps that translate on the client.
 */
export function LanguageSwitch({
  context: { language, setLanguage, t },
  theme,
  placement,
  hrefs,
}: {
  context: LanguageContext;
  theme: 'light' | 'dark';
  placement: 'bottom-start' | 'bottom-end';
  hrefs?: Partial<Record<Language, string>>;
}) {
  // A unique CSS anchor name per switch: Header has two, and a page can have
  // several Headers. header.css uses it to place the dropdown before hydration.
  const anchor = `--rk-language-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <div className="rk-header__language-switch" style={{ '--rk-language-anchor': anchor } as CSSProperties}>
      <span className="rk-header__language-label">{t('header.language')}</span>
      <Dropdown.TriggerContext>
        {/* The trigger's reset (no background, border or padding) used to be an
            inline style. It now lives on .rk-header__language-link in
            header.css, so plain-HTML markup gets it from the stylesheet. */}
        <Dropdown.Trigger className="rk-header__language-link" aria-label={t('header.selectLanguage')}>
          {language} <ChevronDownIcon aria-hidden />
        </Dropdown.Trigger>
        <Dropdown data-color-scheme={theme} placement={placement}>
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
      </Dropdown.TriggerContext>
    </div>
  );
}
