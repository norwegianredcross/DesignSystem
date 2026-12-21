import { forwardRef } from 'react';
import {
  Link as DigDirLink,
  type LinkProps as DigDirLinkProps,
} from '@digdir/designsystemet-react';

export interface LinkProps extends DigDirLinkProps {
  /**
   * `'inline'` keeps the link in the text flow (Digdir's default). `'row'` puts the icon and text
   * on one line and sizes the link to fit. `--rk-link-gap` sets the gap (default `--ds-size-3`).
   * @default 'inline'
   */
  layout?: 'inline' | 'row';
}

/**
 * Renders a hyperlink.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ layout = 'inline', ...props }, ref) => (
    <DigDirLink {...props} ref={ref} data-layout={layout} />
  )
);

Link.displayName = 'Link';
