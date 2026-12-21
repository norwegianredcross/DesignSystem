// Consumer bundlers replace process.env.NODE_ENV. A missing process global means development mode.
declare const process: { env: Record<string, string | undefined> };

let warned = false;

function isProduction(): boolean {
  try {
    return process.env.NODE_ENV === 'production';
  } catch {
    return false;
  }
}

/**
 * Warns once in development when the design system stylesheet isn't loaded.
 * rk-theme.css sets `--rk-styles` on `:root`; it inherits, so reading it from
 * the component's own element also covers iframes and shadow roots. Uses `process.env.NODE_ENV`
 * because the consumer's bundler replaces it; Vite's library build would
 * hardcode `import.meta.env.DEV` to false.
 */
export function warnIfStylesMissing(component: string, element: Element | null): void {
  if (warned || !element) return;
  if (isProduction()) return;
  const view = element.ownerDocument.defaultView;
  if (!view || view.getComputedStyle(element).getPropertyValue('--rk-styles').trim()) return;
  warned = true;
  console.warn(
    `[@norwegianredcross/designsystem] ${component} is rendered without the design system CSS. ` +
      "Import '@norwegianredcross/designsystem/styles' once in your app.",
  );
}

/** Test-only: lets each test start from a clean state. */
export function resetStylesWarning(): void {
  warned = false;
}
