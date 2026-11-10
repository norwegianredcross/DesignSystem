import React, { useState, useEffect, useMemo } from 'react';
import type { Color } from '@digdir/designsystemet-types';
import { RedCrossLogo } from '../../assets/logos/RedCrossLogo';
import { useLanguageOptional, type Language } from '../../context/LanguageContext';
import { Link } from '../Link';
import { Button } from '../Button';
import { Avatar } from '../Avatar';
import { Paragraph } from '../Paragraph';
import { Search } from '../Search';
import { Switch } from '../Switch';
import { Heading } from '../Heading';
import { LanguageSwitch } from './LanguageSwitch';
import { ModeToggle } from './ModeToggle';
// Plain CSS with stable class names (rk-header, rk-header__<part>) instead of a
// CSS Module, so the same markup can be written by hand outside React. Vite
// still bundles it into dist/rk-designsystem.css. See docs/contributing/css.md.
import './header.css';
// The same file again, as a string, for the <style> Header renders itself.
import headerCss from './header.css?inline';
import { MenuHamburgerIcon, XMarkIcon, MagnifyingGlassIcon, HeartIcon } from '@navikt/aksel-icons';

/**
 * One entry in the header's search suggestions. The header owns no data
 * of its own: it used to import the documentation site's search index,
 * which shipped that site's pages to every consumer and searched THEM.
 * Consumers pass their own items; `path` is what `setPage` receives when
 * a suggestion is chosen.
 */
export interface HeaderSearchItem {
  id: string;
  title: string;
  path: string;
}

/**
 * @deprecated `'primary'` was a bespoke value; it now maps to
 * `'primary-color-red'` and the alias will be removed in a later minor —
 * pass the real scope name instead.
 */
export type HeaderLegacyColor = 'primary';

export interface HeaderProps {
  /** Layout density. 'compact' renders a slimmer header with a transparent (non-boxed) logo area and reduced height — useful for documentation sites, dashboards or any app that wants a lighter top bar. Defaults to 'default'. */
  variant?: 'default' | 'compact';
  /**
   * Theme scope for the header extension (top bar) — any real `data-color`
   * scope from the design tokens. The extension background uses the scope's
   * base color with matching contrast text.
   */
  'data-color'?: Color | HeaderLegacyColor;
  activePage?: string;
  setPage?: (pageName: string) => void;
  children?: React.ReactNode;
  /** Show the signed-in user block. Renders only when `userName` is also given — there is no placeholder user. Off by default. */
  showUser?: boolean;
  /** Show search. Suggestions come from `searchItems`. With `searchHref`, search also works without JavaScript; without it, search appears after hydration only and needs `setPage`. Off by default. */
  showSearch?: boolean;
  /**
   * URL of your search results page, e.g. `'/sok'`. Makes search work
   * without JavaScript: before hydration the search button is a plain link
   * to this page, and the search form submits here as a GET request
   * (`/sok?q=<query>`). With `setPage` as well, `setPage` handles it instead.
   */
  searchHref?: string;
  /** Name of the query parameter `searchHref` receives. Defaults to `'q'`. */
  searchParam?: string;
  /** Show the login link. Give it a destination with `loginHref` and/or `onLoginClick`. Off by default. */
  showLogin?: boolean;
  /** Where the login link goes. Without it (and without `onLoginClick`) the link is inert. */
  loginHref?: string;
  /** Called when the login link is activated; with no `loginHref`, the default navigation is suppressed. */
  onLoginClick?: () => void;
  /** Items the search suggestions are matched against (substring on `title`). `path` must be a real URL: each suggestion is a link to it, and `setPage` (if given) receives it instead. Empty by default. */
  searchItems?: HeaderSearchItem[];
  showCta?: boolean;
  ctaLabel?: string;
  ctaIcon?: React.ReactNode;
  /**
   * Where the call-to-action goes, e.g. `'/gi-gave'`. With it, the CTA is a
   * real link and shows without JavaScript. Without it, the CTA is a button
   * that only calls `onCtaClick`, so it appears after hydration only.
   */
  ctaHref?: string;
  onCtaClick?: () => void;
  showThemeToggle?: boolean;
  /**
   * Controlled colour scheme. When set, the Header renders the theme switch
   * from this value and never touches the document itself: the consumer owns
   * the scheme, applies `data-color-scheme` where it wants (a server-rendered
   * page can do so from a cookie, so the switch starts in the right position
   * instead of animating after mount) and hears about changes through
   * `onColorSchemeChange`. When absent, the Header is self-contained as
   * before: after hydration it reads `data-color-scheme` (falling back to the OS preference)
   * and sets it on `<html>` when toggled.
   */
  colorScheme?: 'light' | 'dark';
  /** The toggle's request to change the scheme. Required to make a controlled Header interactive; optional otherwise. */
  onColorSchemeChange?: (scheme: 'light' | 'dark') => void;
  /** Secondary logo slot. Supply an image, link or component with an accessible name.
   * `true` retains the legacy secondaryLogoSrc/secondaryLogoSrcDark behaviour.
   */
  secondaryLogo?: React.ReactNode;
  /** Show the secondary logo on desktop. Mobile visibility is unchanged. */
  showSecondaryLogo?: boolean;
  secondaryLogoSrc?: string;
  secondaryLogoSrcDark?: string;
  secondaryLogoAlt?: string;
  /** Navigation destinations must be real URLs. Rendered on the server; CSS selects the desktop row or native mobile menu. `setPage` is an optional client enhancement. */
  navItems?: { label: string; href: string }[];
  showNavItems?: boolean;
  /** Show the menu toggle on desktop. Always available on mobile, where the desktop navigation is hidden. */
  showMenuButton?: boolean;
  showHeaderExtension?: boolean;
  showModeToggle?: boolean;
  showLanguageSwitch?: boolean;
  /**
   * URL of each language version of the site, e.g. `{ NO: '/', EN: '/en' }`.
   * With it, the language choices are real links and the switch works
   * without JavaScript. Without it, the switch only changes the UI language
   * through the LanguageContext, so it appears after hydration only.
   */
  languageHrefs?: Partial<Record<Language, string>>;
  /** Background color variant for the header extension (top bar). 'tinted' uses a soft pink/red tinted background. */
  extensionColor?: 'primary' | 'neutral' | 'tinted';
  /** Display name shown next to the avatar. Required for the user block to render at all. */
  userName?: string;
  /** Initials rendered inside the avatar circle. Auto-derived from userName if omitted. */
  userInitials?: string;
  /** Avatar image URL. Takes precedence over initials when provided. */
  userAvatarSrc?: string;
  /** Optional click handler on the user block — enables future dropdown/menu integration. */
  onUserClick?: () => void;
}

function deriveInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const EMPTY_SEARCH_ITEMS: HeaderSearchItem[] = [];

/**
 * Splits searchHref into path, existing query parameters and fragment, e.g.
 * '/sok?scope=artikler#treff' -> '/sok', [['scope', 'artikler']], '#treff'.
 * Both search paths need the parts, not the string:
 *  - a GET form REPLACES the action's query with its own fields, so existing
 *    parameters have to travel as hidden inputs or they are lost;
 *  - "view all" builds a URL, and the query has to go before the fragment.
 */
function splitSearchHref(searchHref: string) {
  const hashAt = searchHref.indexOf('#');
  const hash = hashAt === -1 ? '' : searchHref.slice(hashAt);
  const beforeHash = hashAt === -1 ? searchHref : searchHref.slice(0, hashAt);
  const queryAt = beforeHash.indexOf('?');
  const path = queryAt === -1 ? beforeHash : beforeHash.slice(0, queryAt);
  const params = queryAt === -1 ? [] : [...new URLSearchParams(beforeHash.slice(queryAt + 1))];
  return { path, params, hash };
}

/*
 * Header ships its own CSS in the HTML it renders, so it is styled in an app
 * that never imports '@norwegianredcross/designsystem/styles'. Unlike the old
 * useEffect injection, this is part of the server-rendered HTML: it works
 * before hydration and without JavaScript, and as a plain string it can't
 * break Node or Jest the way a JS `import './header.css'` would.
 *
 * It sits in its own layer, declared after Digdir's. It beats Digdir's
 * component rules, as the stylesheet does, but loses to any unlayered CSS:
 * the same rules from styles.css, and the consumer's own overrides. So it only
 * matters when nothing else styles the Header. The first line fixes the layer
 * order even if this <style> lands before Digdir's CSS in the document.
 */
const HEADER_STYLE = `@layer ds.theme, ds.base, ds.components, rk.fallback;
@layer rk.fallback {
${headerCss}
}`;

export const Header = ({
  variant = 'default',
  'data-color': dataColor = 'primary-color-red',
  activePage,
  setPage, 
  children,
  // All three OFF by default: the old defaults showed a placeholder user,
  // a dead login link and a search box over data the consumer never
  // provided, on every page that dropped in a bare <Header />.
  showUser = false,
  showSearch = false,
  searchHref,
  searchParam = 'q',
  showLogin = false,
  loginHref,
  onLoginClick,
  searchItems = EMPTY_SEARCH_ITEMS,
  showCta = false,
  ctaLabel,
  ctaIcon = <HeartIcon aria-hidden />,
  ctaHref,
  onCtaClick,
  showThemeToggle = false,
  colorScheme,
  onColorSchemeChange,
  secondaryLogo = false,
  showSecondaryLogo = true,
  secondaryLogoSrc,
  secondaryLogoSrcDark,
  secondaryLogoAlt = "Secondary Logo",
  navItems,
  showNavItems = true,
  showMenuButton = true,
  showHeaderExtension = false,
  showModeToggle = false,
  showLanguageSwitch = false,
  languageHrefs,
  extensionColor,
  userName,
  userInitials,
  userAvatarSrc,
  onUserClick,
}: HeaderProps) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchButtonRef = React.useRef<HTMLButtonElement>(null);
  const menuOverlayRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const menuId = React.useId();
  const anchorName = `--rk-header-${menuId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [isEnhanced, setIsEnhanced] = useState(false);
  const isColorSchemeControlled = colorScheme !== undefined;
  // Identical initial HTML on server and client. Consumers can provide the
  // initial scheme from a cookie; browser preferences are read after hydration.
  const [uncontrolledTheme, setUncontrolledTheme] = useState<'light' | 'dark'>('light');
  const theme = colorScheme ?? uncontrolledTheme;
  const languageContext = useLanguageOptional();
  // With real language URLs the switch needs no JavaScript; without them it
  // only calls setLanguage, which is useless before hydration.
  const showLanguages = showLanguageSwitch && (isEnhanced || Boolean(languageHrefs));
  const { t } = languageContext;

  useEffect(() => {
    setIsEnhanced(true);
    const current = document.documentElement.getAttribute('data-color-scheme');
    setUncontrolledTheme(current === 'light' || current === 'dark'
      ? current
      : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }, []);

  const closeMenu = () => menuOverlayRef.current?.hidePopover?.();
  const previousPage = React.useRef(activePage);
  useEffect(() => {
    if (previousPage.current === activePage) return;
    previousPage.current = activePage;
    menuOverlayRef.current?.hidePopover?.();
    setIsSearchOpen(false);
    setSearchQuery('');
  }, [activePage]);

  // Search is a client enhancement; menu keyboard behaviour is native.
  useEffect(() => {
    if (!isSearchOpen) return;
    searchInputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsSearchOpen(false);
      searchButtonRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen]);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    // Controlled: only report; the consumer decides what happens to the
    // document. Uncontrolled: apply it here, the consumer may not even know.
    if (!isColorSchemeControlled) {
      setUncontrolledTheme(newTheme);
      document.documentElement.setAttribute('data-color-scheme', newTheme);
    }
    onColorSchemeChange?.(newTheme);
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (setPage) {
      e.preventDefault();
      setPage('home');
    }
    closeMenu();
    setIsSearchOpen(false);
  };

  const toggleSearch = () => {
    setIsSearchOpen(!isSearchOpen);
    closeMenu();
  };

  const handleNavigation = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (setPage) {
      event.preventDefault();
      setPage(href);
    }
    closeMenu();
  };

  const filteredResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const lowerQuery = searchQuery.toLowerCase();
    return searchItems
      .filter((item) => item.title.toLowerCase().includes(lowerQuery))
      .sort((a, b) => {
        const aPrefix = a.title.toLowerCase().startsWith(lowerQuery) ? 0 : 1;
        const bPrefix = b.title.toLowerCase().startsWith(lowerQuery) ? 0 : 1;
        return aPrefix - bPrefix;
      });
  }, [searchQuery, searchItems]);

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const searchTarget = searchHref === undefined ? undefined : splitSearchHref(searchHref);
  // The query parameters searchHref already has, minus the one the search field fills.
  const keptSearchParams = searchTarget?.params.filter(([name]) => name !== searchParam) ?? [];

  /** The results page for a query, e.g. /sok?q=frivillig, keeping searchHref's own parameters and fragment. */
  const searchUrl = (query: string) => {
    if (!searchTarget) return undefined;
    const params = new URLSearchParams([...keptSearchParams, [searchParam, query]]);
    return `${searchTarget.path}?${params}${searchTarget.hash}`;
  };

  // The search field sits in a real <form action={searchHref} method="get">,
  // so Enter and the search button submit it natively. Only when the app
  // routes on the client (setPage) do we take over; with no destination at
  // all, there is nothing to submit to.
  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const query = searchQuery.trim();
    if (!query || setPage || !searchHref) event.preventDefault();
    if (!query || !setPage) return;
    setPage(`search/${encodeURIComponent(query)}`);
    closeSearch();
  };

  // Suggestions and "view all" are real links. A plain left click goes
  // through setPage when there is one; modified clicks (new tab, etc.) and
  // apps without setPage follow the href like any link.
  const handleSearchLink = (event: React.MouseEvent<HTMLAnchorElement>, page: string) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (setPage) {
      event.preventDefault();
      setPage(page);
    }
    closeSearch();
  };

  const ctaContent = (
    <>
      {ctaIcon}
      <span className={ctaIcon ? 'rk-header__button-text' : undefined}>{ctaLabel || t('header.supportUs')}</span>
    </>
  );

  return (
    <>
    {/* React 19 hoists this into <head> and renders it once per href, however
        many Headers the page has. React 18 renders it in place. */}
    <style href="rk-header" precedence="rk">{HEADER_STYLE}</style>
    {/* The attribute sets a real Digdir theme scope, so the extension CSS can
    // use scope-relative variables (--ds-color-base-default etc.) and any
        scope themes it correctly. Legacy 'primary' aliases to the scope it
        always meant. */}
    <header
      className="rk-header"
      // On/off attributes are present or absent, never "false": a selector
      // like [data-enhanced] would match data-enhanced="false" too.
      data-enhanced={isEnhanced || undefined}
      style={{ '--rk-header-anchor': anchorName } as React.CSSProperties}
      data-color={dataColor === 'primary' ? 'primary-color-red' : dataColor}
      data-variant={variant}
      data-header-extension={showHeaderExtension || undefined}
    >
      {showHeaderExtension && (
        <div
          className="rk-header__extension"
          data-color-scheme="light"
          // The variant used to be set twice, as a headerExtensionTinted class
          // and data-extension-color. One data-variant attribute now carries it.
          data-variant={extensionColor}
        >
          <div className="rk-header__extension-content-wrapper">
            {showModeToggle && isEnhanced && (
              <ModeToggle checked={theme === 'dark'} onChange={toggleTheme} label={t('header.darkMode')} />
            )}
            
            {showModeToggle && showLanguageSwitch && isEnhanced && (
              <div className="rk-header__extension-divider" />
            )}

            {showLanguages && (
              <LanguageSwitch context={languageContext} theme={theme} placement="bottom-end" hrefs={languageHrefs} />
            )}
          </div>
        </div>
      )}

      <div className="rk-header__inner">
        {/* Logo Section */}
        <div className="rk-header__logo-wrapper">
          <Link
            href="/"
            className="rk-header__logo rk-header__primary-logo"
            aria-label={t('header.homeAriaLabel')}
            onClick={handleLogoClick}
          >
            <RedCrossLogo className="rk-header__red-cross-logo" />
          </Link>
          
          {secondaryLogo !== false && secondaryLogo != null && secondaryLogo !== '' && (
            <div
              className="rk-header__secondary-logo-wrapper"
              // data-only="mobile" / "desktop" replaces the mobileOnly, desktopOnly
              // and secondaryLogoHiddenOnDesktop classes: shown only below /
              // above the 850px breakpoint.
              data-only={showSecondaryLogo ? undefined : 'mobile'}
            >
              {secondaryLogo === true ? (
                secondaryLogoSrc ? (
                  <img
                    src={theme === 'dark' && secondaryLogoSrcDark ? secondaryLogoSrcDark : secondaryLogoSrc}
                    alt={secondaryLogoAlt}
                    className="rk-header__secondary-logo"
                  />
                ) : (
                  <div className="rk-header__slot-component">
                    <div className="rk-header__slot-container">
                      <p className="rk-header__slot-text">SLOT</p>
                    </div>
                  </div>
                )
              ) : secondaryLogo}
            </div>
          )}
        </div>

        {/* Nav (desktop only) */}
        {showNavItems && navItems && navItems.length > 0 && (
          <nav className="rk-header__nav-items" aria-label={t('header.navigation')}>
            {navItems.map((item, index) => (
              <Link
                key={index}
                href={item.href}
                className="rk-header__nav-link"
                onClick={(event) => handleNavigation(event, item.href)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Actions Section */}
        <div className="rk-header__actions">
          {/* CTA: a link when it has a destination, so it works before and
              without JavaScript; otherwise a callback-only button, which is
              pointless until hydration and so waits for it.
              (data-color="main" was removed from this and the search/menu
              buttons: it matched no theme scope, so they always inherited the
              ancestor's. data-color is compile-checked since 1.4.0.) */}
          {showCta && (ctaHref || isEnhanced) && (
            <Button
              variant="primary"
              data-size="md"
              className="rk-header__cta-button"
              // Below 850px the text is display:none and the icon is
              // aria-hidden, which left the CTA without an accessible name.
              aria-label={ctaLabel || t('header.supportUs')}
              asChild={Boolean(ctaHref)}
              onClick={onCtaClick}
            >
              {ctaHref ? <a href={ctaHref}>{ctaContent}</a> : ctaContent}
            </Button>
          )}

          {/* Theme Toggle - Only show if extension is NOT shown, or if specifically requested via old prop and extension is hidden */}
          {/* Render the main-row toggle unless one actually appears elsewhere.
              Gating on showHeaderExtension alone was wrong twice over: the
              extension only contains a switch when showModeToggle is set, and
              CSS hides the extension below 850px. So asking for the extension
              and a theme toggle, without showModeToggle, produced no toggle at
              all — at any width. */}
          {showThemeToggle && isEnhanced && !(showModeToggle && showHeaderExtension) && (
            <div className="rk-header__theme-toggle" data-only={showModeToggle ? 'desktop' : undefined}>
               <Switch 
                 checked={theme === 'dark'} 
                 onChange={toggleTheme}
                 aria-label={t('header.toggleTheme')}
               />
            </div>
          )}

          {/* User Info - Desktop shows Name + Avatar, Mobile shows Avatar */}
          {/* No placeholder identity: without a real userName there is
              nothing truthful to show, so the block stays out entirely. */}
          {showUser && userName && (() => {
            const displayName = userName;
            const displayInitials = userInitials ?? deriveInitials(userName);
            const isClickable = isEnhanced && Boolean(onUserClick);
            return (
              <div
                className="rk-header__user-info"
                onClick={onUserClick}
                role={isClickable ? 'button' : undefined}
                tabIndex={isClickable ? 0 : undefined}
                onKeyDown={isClickable ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onUserClick?.();
                  }
                } : undefined}
              >
                <Paragraph data-size="md" className="rk-header__user-name">{displayName}</Paragraph>
                <Avatar
                  aria-label={displayName}
                  variant="circle"
                  initials={userAvatarSrc ? undefined : displayInitials}
                >
                  {userAvatarSrc ? (
                    <img src={userAvatarSrc} alt="" className="rk-header__avatar-image" />
                  ) : undefined}
                </Avatar>
              </div>
            );
          })()}

          {/* Login Link */}
          {showLogin && (loginHref || isEnhanced) && (
            <a
              href={loginHref ?? '#'}
              className="rk-header__login-link"
              onClick={
                onLoginClick
                  ? (event) => {
                      // A handler without a destination is the whole
                      // navigation; with one, both run (handler first).
                      if (!loginHref) event.preventDefault();
                      onLoginClick();
                    }
                  : undefined
              }
            >
              <Paragraph data-size="md" className="rk-header__login-text">{t('header.login')}</Paragraph>
              <div className="rk-header__underline"></div>
            </a>
          )}

          {/* Search Button: before hydration, a link to the search page (when
              there is one); after, the toggle for the search panel. */}
          {showSearch && !isEnhanced && searchHref && (
            <div className="rk-header__search-button-wrapper">
              <Button asChild variant="secondary" data-size="md">
                <a href={searchHref}>
                  <MagnifyingGlassIcon aria-hidden />
                  <span className="rk-header__button-text">{t('header.search')}</span>
                </a>
              </Button>
            </div>
          )}
          {showSearch && isEnhanced && (
            <div className="rk-header__search-button-wrapper">
               <Button
                ref={searchButtonRef}
                variant="secondary"
                data-size="md"
                onClick={toggleSearch}
                aria-expanded={isSearchOpen}
                aria-label={isSearchOpen ? t('header.closeSearch') : t('header.openSearch')}
              >
                {isSearchOpen ? (
                  <XMarkIcon aria-hidden />
                ) : (
                  <MagnifyingGlassIcon aria-hidden />
                )}
                <span className="rk-header__button-text">{isSearchOpen ? t('header.close') : t('header.search')}</span>
              </Button>
            </div>
          )}

        {/* Menu Button */}
          <Button
            variant="primary"
            data-size="md"
            popovertarget={menuId}
            onClick={() => setIsSearchOpen(false)}
            aria-label={t('header.menu')}
            className="rk-header__menu-button" data-only={showMenuButton ? undefined : 'mobile'}
          >
            <MenuHamburgerIcon aria-hidden />
            <span className="rk-header__button-text">{t('header.menu')}</span>
          </Button>
        </div>
      </div>

      {/* Slottable Menu Area */}
      <div
        id={menuId}
        popover="auto"
        role="region"
        aria-label={t('header.menu')}
        tabIndex={-1}
        autoFocus
        className="rk-header__menu-overlay"
        ref={menuOverlayRef}
      >
          <Button variant="tertiary" popovertarget={menuId} className="rk-header__menu-close">
            <XMarkIcon aria-hidden /> {t('header.closeMenu')}
          </Button>
          <div className="rk-header__menu-content">
            <div className="rk-header__menu-left-column" />
            <div className="rk-header__menu-right-column">
              {/* Language and Mode Toggle - Above slot component on mobile */}
              {(showLanguages || (showModeToggle && isEnhanced)) && (
                <div className="rk-header__menu-utilities">
                  {showLanguages && (
                    <LanguageSwitch context={languageContext} theme={theme} placement="bottom-start" hrefs={languageHrefs} />
                  )}
                  {showModeToggle && isEnhanced && (
                    <ModeToggle checked={theme === 'dark'} onChange={toggleTheme} label={t('header.darkMode')} />
                  )}
                </div>
              )}
              <div className="rk-header__slot-content">
                {children}
                {showNavItems && navItems && navItems.length > 0 && (
                  <nav className="rk-header__nav-list" data-only="mobile" aria-label={t('header.menuNavigation')}>
                    {navItems.map((item, index) => (
                      <Link 
                        key={index} 
                        href={item.href} 
                        className="rk-header__nav-link"
                        onClick={(event) => handleNavigation(event, item.href)}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                )}
              </div>
              <div className="rk-header__menu-brand">
                  <RedCrossLogo className="rk-header__red-cross-logo" />
              </div>
            </div>
          </div>
      </div>

      {/* Search Overlay */}
      {isSearchOpen && (
        <div className="rk-header__search-overlay">
            <form
              className="rk-header__search-content"
              role="search"
              action={searchTarget ? searchTarget.path + searchTarget.hash : undefined}
              method="get"
              onSubmit={handleSearchSubmit}
            >
              {/* A GET submit replaces the action's query, so searchHref's own
                  parameters (/sok?scope=artikler) travel as hidden fields. */}
              {keptSearchParams.map(([name, value], index) => (
                <input key={`${name}-${index}`} type="hidden" name={name} value={value} />
              ))}
              <Search>
                <Search.Input 
                  ref={searchInputRef}
                  name={searchParam}
                  aria-label={t('header.search')} 
                  placeholder={t('header.searchPlaceholder')} 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              {/* type="submit" (Digdir's default): submits the form above. */}
              <Search.Button aria-label={t('header.search')} />
              <Search.ClearButton onClick={() => setSearchQuery('')} aria-label={t('header.clearSearch')} />
            </Search>

            {/* Live announcement for screen readers: the suggestion list
                appears and changes purely visually below the input, so a
                screen-reader user typing hears nothing. role="status" is a
                polite live region - the browser announces its text content
                whenever it changes, without stealing focus. ds-sr-only
                keeps it visually hidden but present for AT. */}
            {searchQuery && (
              <div role="status" className="ds-sr-only">
                {filteredResults.length > 0
                  ? t('header.suggestionCount').replace('{count}', String(Math.min(filteredResults.length, 5)))
                  : `${t('header.noResults')} ${searchQuery}`}
              </div>
            )}
            {searchQuery && (
              <div className="rk-header__search-results">
                {filteredResults.length > 0 ? (
                  <div className="rk-header__suggestions-section">
                    <Heading level={3} data-size="2xs" className="rk-header__suggestions-title">{t('header.suggestions')}</Heading>
                    <ul className="rk-header__result-list">
                      {filteredResults.slice(0, 5).map((result) => (
                        <li key={result.id} className="rk-header__result-item">
                          <a
                            href={result.path}
                            className="rk-header__result-link"
                            onClick={(event) => handleSearchLink(event, result.path)}
                          >
                            <span className="rk-header__suggestion-icon">
                              <MagnifyingGlassIcon aria-hidden />
                            </span>
                            <span className="rk-header__suggestion-text">
                              {/* Simple highlighting: Split by query and color match */}
                              {(() => {
                                const matchIndex = result.title.toLowerCase().indexOf(searchQuery.toLowerCase());
                                if (matchIndex === -1) return <span className="rk-header__remaining-text">{result.title}</span>;
                                
                                const before = result.title.slice(0, matchIndex);
                                const match = result.title.slice(matchIndex, matchIndex + searchQuery.length);
                                const after = result.title.slice(matchIndex + searchQuery.length);
                                
                                return (
                                  <>
                                    <span className="rk-header__remaining-text">{before}</span>
                                    <span className="rk-header__highlighted-text">{match}</span>
                                    <span className="rk-header__remaining-text">{after}</span>
                                  </>
                                );
                              })()}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                    {filteredResults.length > 5 && (searchHref ? (
                      <Link
                        href={searchUrl(searchQuery.trim())}
                        data-color="neutral"
                        className="rk-header__view-all-link"
                        onClick={(event) => handleSearchLink(event, `search/${encodeURIComponent(searchQuery.trim())}`)}
                      >
                        {t('header.viewAll')} ({filteredResults.length})
                      </Link>
                    ) : setPage && (
                      // No results page to link to: "view all" is the same as
                      // submitting the search, which setPage handles.
                      <button type="submit" data-color="neutral" className="ds-link rk-header__view-all-link">
                        {t('header.viewAll')} ({filteredResults.length})
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rk-header__no-results">
                    <Paragraph>{t('header.noResults')} "{searchQuery}"</Paragraph>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>
      )}
    </header>
    </>
  );
};
