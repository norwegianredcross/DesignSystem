import { forwardRef } from 'react';
import {
  Card as DigDirCard,
  type CardProps as DigDirCardProps,
  CardBlock as DigDirCardBlock,
} from '@digdir/designsystemet-react';
import styles from './styles.module.css';

/**
 * Card-komponent for innholdskort.
 *
 * Overskriften i kortet har størrelsen heading-sm, uten understreking. Den understrekes når
 * pekeren er over kortet.
 */
export type CardProps = DigDirCardProps;
export const Card = forwardRef<HTMLDivElement, CardProps>(({ className, ...props }, ref) => (
  <DigDirCard
    {...props}
    ref={ref}
    className={[styles.card, className].filter(Boolean).join(' ')}
  />
));
export const CardBlock: typeof DigDirCardBlock = DigDirCardBlock;

Card.displayName = 'Card';
