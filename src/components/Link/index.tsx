import { forwardRef } from 'react';
import {
  Link as DigDirLink,
  type LinkProps as DigDirLinkProps,
} from '@digdir/designsystemet-react';

export interface LinkProps extends DigDirLinkProps {
  /**
   * `'inline'` holder lenken i teksten rundt (Digdirs vanlige oppførsel). `'row'` legger ikon og
   * tekst på én linje, og lenken tar bare den plassen den trenger.
   * Avstanden mellom dem styres med `--rk-link-gap` (standard `--ds-size-3`).
   * @default 'inline'
   */
  layout?: 'inline' | 'row';
}

/**
 * Link-komponent for hyperkoblinger.
 */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ layout = 'inline', ...props }, ref) => (
    <DigDirLink {...props} ref={ref} data-layout={layout} />
  )
);

Link.displayName = 'Link';
