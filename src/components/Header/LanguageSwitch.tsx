import { ChevronDownIcon } from '@navikt/aksel-icons';
import { Dropdown } from '../Dropdown';
import type { useLanguageOptional } from '../../context/LanguageContext';

type LanguageContext = ReturnType<typeof useLanguageOptional>;

/**
 * Header-internal molecule (not exported from the package). Header shows the
 * language switch in two places, the extension bar and the menu, which used to
 * be two hand-copied blocks of the same markup. Only the dropdown placement
 * differs between them.
 */
export function LanguageSwitch({
  context: { language, setLanguage, t },
  theme,
  placement,
}: {
  context: LanguageContext;
  theme: 'light' | 'dark';
  placement: 'bottom-start' | 'bottom-end';
}) {
  return (
    <div className="rk-header__language-switch">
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
            <Dropdown.Item>
              <Dropdown.Button onClick={() => setLanguage('NO')}>Norsk (NO)</Dropdown.Button>
            </Dropdown.Item>
            <Dropdown.Item>
              <Dropdown.Button onClick={() => setLanguage('EN')}>English (EN)</Dropdown.Button>
            </Dropdown.Item>
          </Dropdown.List>
        </Dropdown>
      </Dropdown.TriggerContext>
    </div>
  );
}
