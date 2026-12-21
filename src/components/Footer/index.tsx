import React from 'react';
import type { Color } from '@digdir/designsystemet-types';
import './footer.css';
import { warnIfStylesMissing } from '../../utils/warnIfStylesMissing';
import { Link } from '../Link';
import { Button } from '../Button';
import { Input } from '../Input';
import { GraphicElement } from '../GraphicElement';
import { RedCrossLogo } from '../../assets/logos/RedCrossLogo';
import { useLanguageOptional } from '../../context/LanguageContext';

export interface FooterLink {
  label: string;
  href: string;
}

export interface SocialLink {
  /** Icon element from @navikt/aksel-icons or custom SVG */
  icon: React.ReactNode;
  /** Visible text (e.g., "Facebook") */
  label: string;
  /** URL for the social link */
  href: string;
}

export interface ContactPerson {
  /** Contact person's name */
  name: string;
  /** Role or title */
  role: string;
  /** Email address */
  email: string;
  /** Phone number (optional) */
  phone?: string;
  /** Address (optional) */
  address?: string;
}

export interface LegalLink {
  /** Link text */
  label: string;
  /** URL for the link */
  href: string;
}

const LEGACY_COLORS = { primary: 'primary-color-red', additional: 'additional-color-ocean' } as const;

/**
 * @deprecated `'primary'` and `'additional'` were bespoke values; they now map
 * to `'primary-color-red'` and `'additional-color-ocean'` and the aliases will
 * be removed in the next major — pass the real scope name instead.
 */
export type FooterLegacyColor = keyof typeof LEGACY_COLORS;

export interface FooterProps extends React.ComponentPropsWithoutRef<'footer'> {
  /**
   * Theme scope for the main section — any real `data-color` scope from the
   * design tokens. The background uses the scope's tinted background token.
   */
  'data-color'?: Color | FooterLegacyColor;
  /** Footer layout variant. 'columns' renders N navigation columns (from `columns`) + an organisation meta row + a legal/copyright row. */
  variant?: 'default' | 'contact' | 'columns';
  /** Force a colour scheme on the footer (applies `data-color-scheme`). Lets any project render a light or dark footer from the same tokens. */
  colorScheme?: 'light' | 'dark';
  /** Navigation columns for the `columns` variant. */
  columns?: { title: string; links: FooterLink[] }[];
  /** Show decorative GraphicElement shapes in the corners */
  showGraphicElements?: boolean;
  /** Newsletter section description text */
  newsletterDescription?: string;
  /** Newsletter input placeholder text */
  newsletterPlaceholder?: string;
  /** Accessible name of the newsletter e-mail field. A placeholder is not a label: it vanishes on input and is skipped by some assistive technology. Defaults to the translated "E-postadresse". */
  newsletterInputLabel?: string;
  /** Newsletter button text */
  newsletterButtonText?: string;
  /** Newsletter consent text */
  newsletterConsentText?: React.ReactNode;
  /** Native newsletter endpoint. Receives the email field without JavaScript; the consuming application handles validation, subscription and the response. */
  newsletterAction?: string;
  /** Native form method. Defaults to POST so email addresses are not put in the URL. */
  newsletterMethod?: 'get' | 'post';
  /** Field name expected by the newsletter endpoint. Defaults to "email". */
  newsletterInputName?: string;
  /** Optional client enhancement. Overrides native submission after hydration; provide newsletterAction for a working no-JavaScript baseline. */
  onNewsletterSubmit?: (email: string) => void;
  /** Hide the newsletter section */
  hideNewsletter?: boolean;
  /** Shortcut links for the "Snarveier" column */
  shortcutsLinks?: FooterLink[];
  /** Links for the "Lenker" column */
  linksLinks?: FooterLink[];
  /** Title for shortcuts column */
  shortcutsTitle?: string;
  /** Title for links column */
  linksTitle?: string;
  /** Visiting address lines */
  visitingAddress?: string[];
  /** Organization number */
  organizationNumber?: string;
  /** Email address */
  email?: string;
  /** Show primary (Red Cross) logo in white section */
  showPrimaryLogo?: boolean;
  /** Primary logo source (if custom logo is needed instead of default Red Cross SVG) */
  primaryLogoSrc?: string;
  /** Primary logo alt text */
  primaryLogoAlt?: string;
  /** Content beside the logo in the white section (`default` and `contact`; `columns` does not render it) */
  whiteSectionSlot?: React.ReactNode;
  /** Social media links with icons (contact variant) */
  socialLinks?: SocialLink[];
  /** Contact person cards (contact variant) */
  contactPersons?: ContactPerson[];
  /** Bottom legal links row (contact variant) */
  legalLinks?: LegalLink[];
  /** Title for social links section (contact variant) */
  socialLinksTitle?: string;
  /** Title for contact persons section (contact variant) */
  contactPersonsTitle?: string;
}

export const Footer = React.forwardRef<HTMLElement, FooterProps>(({
  'data-color': dataColor = 'neutral',
  variant = 'default',
  colorScheme,
  columns,
  showGraphicElements = false,
  newsletterDescription = 'Få nyheter fra Røde Kors på e-post.',
  newsletterPlaceholder = 'E-postadresse',
  newsletterInputLabel,
  newsletterButtonText = 'Meld deg på',
  newsletterConsentText,
  onNewsletterSubmit,
  newsletterAction,
  newsletterMethod = 'post',
  newsletterInputName = 'email',
  hideNewsletter = false,
  shortcutsLinks,
  linksLinks,
  shortcutsTitle,
  linksTitle,
  visitingAddress = ['Hausmannsgate 7 (Korsegården)', '0186 Oslo'],
  organizationNumber = 'XXX XXX XXX',
  email = 'post@redcross.no',
  showPrimaryLogo = true,
  primaryLogoSrc,
  primaryLogoAlt = 'Røde Kors Logo',
  whiteSectionSlot,
  socialLinks = [],
  contactPersons = [],
  legalLinks = [],
  socialLinksTitle,
  contactPersonsTitle,
  className,
  ...rest
}, ref) => {
  const currentYear = new Date().getFullYear();
  const { t } = useLanguageOptional();
  // Legacy aliases map to the scopes their CSS always rendered as (the old
  // rules used the red and ocean tinted backgrounds). With a real scope on
  // the DOM, one scope-generic CSS rule covers every theme.
  const colorScope = dataColor && dataColor in LEGACY_COLORS ? LEGACY_COLORS[dataColor as FooterLegacyColor] : dataColor;
  const [isEnhanced, setIsEnhanced] = React.useState(false);
  React.useEffect(() => setIsEnhanced(true), []);
  const ownRef = React.useRef<HTMLElement | null>(null);
  const footerRef = React.useCallback(
    (node: HTMLElement | null) => {
      ownRef.current = node;
      if (typeof ref !== 'function') {
        if (ref) ref.current = node;
        return;
      }
      // React 19 callback refs may return a cleanup; keep it.
      const cleanup: unknown = ref(node);
      if (typeof cleanup === 'function') {
        return () => {
          ownRef.current = null;
          cleanup();
        };
      }
      return undefined;
    },
    [ref],
  );
  React.useEffect(() => warnIfStylesMissing('Footer', ownRef.current), []);
  const canSubmitNewsletter = Boolean(newsletterAction || (isEnhanced && onNewsletterSubmit));

  // Helper to get translation with proper fallback (avoids showing raw keys like "footer.contact.phone")
  const tWithFallback = (key: string, fallback: string): string => {
    const result = t(key);
    return result === key ? fallback : result;
  };

  const handleNewsletterSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (onNewsletterSubmit) {
      event.preventDefault();
      const email = new FormData(event.currentTarget).get(newsletterInputName);
      if (typeof email === 'string') onNewsletterSubmit(email);
    } else if (!newsletterAction) {
      event.preventDefault();
    }
  };

  // Default shortcut links
  const defaultShortcutsLinks: FooterLink[] = [
    { label: tWithFallback('footer.shortcutsLinks.services', 'Tilbudene'), href: '#' },
    { label: tWithFallback('footer.shortcutsLinks.volunteer', 'Bli frivillig'), href: '#' },
    { label: tWithFallback('footer.shortcutsLinks.ourWork', 'Vårt arbeid'), href: '#' },
    { label: tWithFallback('footer.shortcutsLinks.about', 'Om Røde Kors'), href: '#' },
    { label: tWithFallback('footer.shortcutsLinks.support', 'Støtt arbeidet'), href: '#' },
    { label: tWithFallback('footer.shortcutsLinks.contact', 'Kontakt oss'), href: '#' },
  ];

  // Default links for "Lenker" column
  const defaultLinksLinks: FooterLink[] = [
    { label: tWithFallback('footer.legal.privacy', 'Personvern'), href: '#' },
    { label: tWithFallback('footer.legal.press', 'For presse'), href: '#' },
    { label: tWithFallback('footer.legal.procurement', 'Regler for innkjøp'), href: '#' },
    { label: tWithFallback('footer.legal.whistleblowing', 'Varsling/Misconduct'), href: '#' },
  ];

  const defaultConsentText = (
    <>
      Ved å trykke "{newsletterButtonText}" samtykker du til å motta nyhetsbrev.
      <br />
      Du kan når som helst melde deg av nyhetsbrevet uten kostnad.
    </>
  );

  const shortcuts = shortcutsLinks || defaultShortcutsLinks;
  const links = linksLinks || defaultLinksLinks;

  // Render helpers keep the same DOM nodes through hydration and rerenders.
  const renderSocialLinks = () => (
    <div className="rk-footer__social-links-section">
      {socialLinksTitle && (
        <h2 className="rk-footer__social-links-title">
          {socialLinksTitle}
        </h2>
      )}
      <ul className="rk-footer__social-links-list">
        {socialLinks.map((link, index) => (
          <li key={index}>
            <Link href={link.href} className="rk-footer__social-link">
              <span className="rk-footer__social-link-icon">{link.icon}</span>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const renderContactPerson = (person: ContactPerson, index: number) => (
    <div key={index} className="rk-footer__contact-person-card">
      <p className="rk-footer__contact-person-name">{person.name}</p>
      <p className="rk-footer__contact-person-role">{person.role}</p>
      <div className="rk-footer__contact-person-details">
        <p className="rk-footer__contact-person-email">
          <span className="rk-footer__contact-person-label">{tWithFallback('footer.contact.email', 'E-post')}:</span>{' '}
          <Link href={`mailto:${person.email}`}>{person.email}</Link>
        </p>
        {person.phone && (
          <p className="rk-footer__contact-person-phone">
            <span className="rk-footer__contact-person-label">{tWithFallback('footer.contact.phone', 'Telefon')}:</span>{' '}
            {person.phone}
          </p>
        )}
        {person.address && (
          <p className="rk-footer__contact-person-address">{person.address}</p>
        )}
      </div>
    </div>
  );

  const renderContactPersons = () => (
    <div className="rk-footer__contact-persons-section">
      {contactPersonsTitle && (
        <h2 className="rk-footer__contact-persons-title">
          {contactPersonsTitle}
        </h2>
      )}
      <div className="rk-footer__contact-persons-grid">
        {contactPersons.map(renderContactPerson)}
      </div>
    </div>
  );

  const renderLegalLinks = () => (
    <ul className="rk-footer__legal-links-row">
      {legalLinks.map((link, index) => (
        <li key={index}>
          <Link href={link.href} className="rk-footer__legal-link">
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  // Render columns variant (N nav columns + meta row + legal/copyright row)
  if (variant === 'columns') {
    const defaultColumns: { title: string; links: FooterLink[] }[] = [
      {
        title: tWithFallback('footer.contact.title', 'Kontakt'),
        links: defaultShortcutsLinks,
      },
      {
        title: tWithFallback('footer.bidra', 'Bidra'),
        links: defaultShortcutsLinks,
      },
      {
        title: tWithFallback('footer.shortcuts', 'Snarveier'),
        links: defaultShortcutsLinks,
      },
    ];
    const dpColumns = columns && columns.length > 0 ? columns : defaultColumns;
    const dpLegal = legalLinks.length > 0 ? legalLinks : defaultLinksLinks;

    return (
      <footer {...rest} ref={footerRef} className={['rk-footer', className].filter(Boolean).join(' ')} data-color={colorScope} data-color-scheme={colorScheme}>
        <div className="rk-footer__columns-main">
          <div className="rk-footer__columns-container">
            {/* Navigation columns */}
            <div className="rk-footer__columns-grid">
              {dpColumns.map((col, i) => (
                <nav key={i} className="rk-footer__columns-column" aria-label={col.title}>
                  <h2 className="rk-footer__columns-title">{col.title}</h2>
                  <ul className="rk-footer__columns-list">
                    {col.links.map((link, j) => (
                      <li key={j}>
                        <Link href={link.href} className="rk-footer__columns-link">
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>

            <hr className="rk-footer__columns-divider" />

            {/* Meta row: address / org number / email */}
            <div className="rk-footer__columns-meta">
              <h2 className="ds-sr-only">{tWithFallback('footer.contact.title', 'Kontakt')}</h2>
              <div className="rk-footer__columns-meta-col">
                <h3 className="rk-footer__columns-meta-title">
                  {tWithFallback('footer.contact.visitingAddress', 'Besøksadresse')}
                </h3>
                {visitingAddress.map((line, index) => (
                  <p key={index} className="rk-footer__columns-meta-text">{line}</p>
                ))}
              </div>
              <div className="rk-footer__columns-meta-col">
                <h3 className="rk-footer__columns-meta-title">
                  {tWithFallback('footer.contact.organizationNumber', 'Organisasjonsnummer')}
                </h3>
                <p className="rk-footer__columns-meta-text">{organizationNumber}</p>
              </div>
              <div className="rk-footer__columns-meta-col">
                <h3 className="rk-footer__columns-meta-title">
                  {tWithFallback('footer.contact.email', 'E-post')}
                </h3>
                <p className="rk-footer__columns-meta-text">{email}</p>
              </div>
            </div>

            <hr className="rk-footer__columns-divider" />

            {/* Bottom row: legal links + copyright */}
            <div className="rk-footer__columns-bottom">
              <ul className="rk-footer__columns-legal">
                {dpLegal.map((link, index) => (
                  <li key={index}>
                    <Link href={link.href} className="rk-footer__columns-legal-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="rk-footer__columns-copyright">
                © {currentYear} {tWithFallback('footer.copyright', 'Røde Kors')}
              </p>
            </div>

          </div>
        </div>

        {/* Full-width white band with the brand logo — shared across all variants. */}
        {showPrimaryLogo && (
          <div className="rk-footer__white-section" data-color-scheme="light">
            <div className="rk-footer__white-container">
              <div className="rk-footer__white-content">
                {primaryLogoSrc ? (
                  <img
                    src={primaryLogoSrc}
                    alt={primaryLogoAlt}
                    className="rk-footer__logo"
                    loading="lazy"
                  />
                ) : (
                  <div className="rk-footer__logo">
                    <RedCrossLogo className="rk-footer__red-cross-logo" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </footer>
    );
  }

  // Render contact variant
  if (variant === 'contact') {
    return (
      <footer {...rest} ref={footerRef} className={['rk-footer', className].filter(Boolean).join(' ')} data-color={colorScope} data-color-scheme={colorScheme}>
        {/* Main Section */}
        <div className="rk-footer__main-section">
          <div className="rk-footer__main-container">
            {/* Top-right GraphicElement */}
            {showGraphicElements && (
              <div className="rk-footer__graphic-element-top-right">
                <GraphicElement shape="angle" position="top-right" size="md" aria-hidden />
              </div>
            )}

            {/* Content Row: Social Links + Contact Persons */}
            <div className="rk-footer__content-row-contact">
              {socialLinks.length > 0 && renderSocialLinks()}
              {contactPersons.length > 0 && renderContactPersons()}
            </div>

            {/* Divider */}
            <div className="rk-footer__divider" />

            {/* Contact Information Section */}
            <div className="rk-footer__contact-section">
              <h2 className="ds-sr-only">{tWithFallback('footer.contact.title', 'Kontakt')}</h2>
              <div className="rk-footer__contact-column">
                <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.visitingAddress', 'Besøksadresse')}</h3>
                <div className="rk-footer__contact-content">
                  {visitingAddress.map((line, index) => (
                    <p key={index}>{line}</p>
                  ))}
                </div>
              </div>

              <div className="rk-footer__contact-column">
                <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.organizationNumber', 'Organisasjonsnummer')}</h3>
                <p className="rk-footer__contact-content">{organizationNumber}</p>
              </div>

              <div className="rk-footer__contact-column">
                <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.email', 'E-post')}</h3>
                <p className="rk-footer__contact-content">{email}</p>
              </div>
            </div>

            {/* Divider */}
            <div className="rk-footer__divider" />

            {/* Bottom Row: Legal Links + Copyright */}
            <div className="rk-footer__bottom-row-contact">
              {legalLinks.length > 0 && renderLegalLinks()}
              <p className="rk-footer__copyright-text">
                © {currentYear} {tWithFallback('footer.copyright', 'Røde Kors')}
              </p>
            </div>

            {/* Bottom-left GraphicElement */}
            {showGraphicElements && (
              <div className="rk-footer__graphic-element-bottom-left">
                <GraphicElement shape="angle" position="bottom-left" size="md" aria-hidden />
              </div>
            )}
          </div>
        </div>

        {/* White Background Section */}
        <div className="rk-footer__white-section">
          <div className="rk-footer__white-container">
            <div className="rk-footer__white-content">
              {showPrimaryLogo && (
                primaryLogoSrc ? (
                  <img
                    src={primaryLogoSrc}
                    alt={primaryLogoAlt}
                    className="rk-footer__logo"
                    loading="lazy"
                  />
                ) : (
                  <div className="rk-footer__logo">
                    <RedCrossLogo className="rk-footer__red-cross-logo" />
                  </div>
                )
              )}
              {whiteSectionSlot && (
                <div className="rk-footer__slot-large">
                  {whiteSectionSlot}
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>
    );
  }

  // Render default variant
  return (
    <footer {...rest} ref={footerRef} className={['rk-footer', className].filter(Boolean).join(' ')} data-color={colorScope} data-color-scheme={colorScheme}>
      {/* Main Section */}
      <div className="rk-footer__main-section">
        <div className="rk-footer__main-container">
          {/* Top-right GraphicElement */}
          {showGraphicElements && (
            <div className="rk-footer__graphic-element-top-right">
              <GraphicElement shape="angle" position="top-right" size="md" aria-hidden />
            </div>
          )}

          {/* Content Row: Newsletter + Links */}
          <div className="rk-footer__content-row">
            {/* Newsletter Section */}
            {!hideNewsletter && (
              <div className="rk-footer__newsletter-section">
                <p className="rk-footer__newsletter-description">{newsletterDescription}</p>
                <form
                  className="rk-footer__newsletter-form"
                  action={newsletterAction}
                  method={newsletterMethod}
                  onSubmit={handleNewsletterSubmit}
                >
                  <div className="rk-footer__newsletter-input-group">
                    <Input
                      type="email"
                      aria-label={newsletterInputLabel ?? tWithFallback('footer.newsletterEmailLabel', 'E-postadresse')}
                      placeholder={newsletterPlaceholder}
                      name={newsletterInputName}
                      autoComplete="email"
                      required
                      disabled={!canSubmitNewsletter}
                      className="rk-footer__newsletter-input"
                    />
                    <Button type="submit" variant="primary" data-color="neutral" disabled={!canSubmitNewsletter}>
                      {newsletterButtonText}
                    </Button>
                  </div>
                </form>
                <p className="rk-footer__consent-text">
                  {newsletterConsentText || defaultConsentText}
                </p>
              </div>
            )}

            {/* Links Columns */}
            <div className="rk-footer__links-section">
              {/* Snarveier Column */}
              <nav className="rk-footer__links-column" aria-label={shortcutsTitle || tWithFallback('footer.shortcuts', 'Snarveier')}>
                <h2 className="rk-footer__links-title">{shortcutsTitle || tWithFallback('footer.shortcuts', 'Snarveier')}</h2>
                <ul className="rk-footer__links-list">
                  {shortcuts.map((link, index) => (
                    <li key={index}>
                      <Link href={link.href} className="rk-footer__links-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              {/* Lenker Column */}
              <nav className="rk-footer__links-column" aria-label={linksTitle || tWithFallback('footer.links', 'Lenker')}>
                <h2 className="rk-footer__links-title">{linksTitle || tWithFallback('footer.links', 'Lenker')}</h2>
                <ul className="rk-footer__links-list">
                  {links.map((link, index) => (
                    <li key={index}>
                      <Link href={link.href} className="rk-footer__links-link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>

          {/* Divider */}
          <div className="rk-footer__divider" />

          {/* Contact Information Section */}
          <div className="rk-footer__contact-section">
            <h2 className="ds-sr-only">{tWithFallback('footer.contact.title', 'Kontakt')}</h2>
            <div className="rk-footer__contact-column">
              <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.visitingAddress', 'Besøksadresse')}</h3>
              <div className="rk-footer__contact-content">
                {visitingAddress.map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </div>
            </div>

            <div className="rk-footer__contact-column">
              <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.organizationNumber', 'Organisasjonsnummer')}</h3>
              <p className="rk-footer__contact-content">{organizationNumber}</p>
            </div>

            <div className="rk-footer__contact-column">
              <h3 className="rk-footer__contact-title">{tWithFallback('footer.contact.email', 'E-post')}</h3>
              <p className="rk-footer__contact-content">{email}</p>
            </div>
          </div>

          {/* Divider */}
          <div className="rk-footer__divider" />

          {/* Copyright */}
          <div className="rk-footer__copyright-section">
            <p className="rk-footer__copyright-text">
              © {currentYear} {tWithFallback('footer.copyright', 'Røde Kors')}
            </p>
          </div>

          {/* Bottom-left GraphicElement */}
          {showGraphicElements && (
            <div className="rk-footer__graphic-element-bottom-left">
              <GraphicElement shape="angle" position="bottom-left" size="md" aria-hidden />
            </div>
          )}
        </div>
      </div>

      {/* White Background Section */}
      <div className="rk-footer__white-section">
        <div className="rk-footer__white-container">
          <div className="rk-footer__white-content">
            {showPrimaryLogo && (
              primaryLogoSrc ? (
                <img
                  src={primaryLogoSrc}
                  alt={primaryLogoAlt}
                  className="rk-footer__logo"
                  loading="lazy"
                />
              ) : (
                <div className="rk-footer__logo">
                  <RedCrossLogo className="rk-footer__red-cross-logo" />
                </div>
              )
            )}
            {whiteSectionSlot && (
              <div className="rk-footer__slot-large">
                {whiteSectionSlot}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
});

Footer.displayName = 'Footer';
