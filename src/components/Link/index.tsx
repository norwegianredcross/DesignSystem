import { forwardRef } from 'react';
import {
  Link as DigDirLink,
  type LinkProps as DigDirLinkProps,
} from '@digdir/designsystemet-react';
import styles from './styles.module.css';

/**
 * Link-komponent for hyperkoblinger.
 */
export interface LinkProps extends DigDirLinkProps {
  /**
   * `'inline'` holder lenken i teksten rundt (Digdirs vanlige oppførsel). `'row'` legger ikon og
   * tekst på én linje, og lenken tar bare den plassen den trenger.
   * Avstanden mellom dem styres med `--rk-link-gap` (standard `--ds-size-3`).
   * @default 'inline'
   */
  layout?: 'inline' | 'row';
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ layout = 'inline', className, ...props }, ref) => (
    <DigDirLink
      {...props}
      ref={ref}
      className={[styles.link, className].filter(Boolean).join(' ')}
      data-layout={layout}
    />
  )
);

Link.displayName = 'Link';
