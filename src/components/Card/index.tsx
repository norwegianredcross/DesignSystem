import {
  Card as DigDirCard,
  type CardProps as DigDirCardProps,
  CardBlock as DigDirCardBlock,
} from '@digdir/designsystemet-react';

/**
 * The card heading uses size heading-sm with no underline.
 * Hovering over a clickable card underlines its heading.
 */
export type CardProps = DigDirCardProps;
export const Card: typeof DigDirCard = DigDirCard;
export const CardBlock: typeof DigDirCardBlock = DigDirCardBlock;

Card.displayName = 'Card';
