import {
  Card as DigDirCard,
  type CardProps as DigDirCardProps,
  CardBlock as DigDirCardBlock,
} from '@digdir/designsystemet-react';

/**
 * Card-komponent for innholdskort.
 *
 * Overskriften i kortet har størrelsen heading-sm, uten understreking. I et kort som kan klikkes
 * understrekes den når pekeren er over kortet.
 */
export type CardProps = DigDirCardProps;
export const Card: typeof DigDirCard = DigDirCard;
export const CardBlock: typeof DigDirCardBlock = DigDirCardBlock;

Card.displayName = 'Card';
