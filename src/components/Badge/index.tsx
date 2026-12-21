import { forwardRef, type ForwardRefExoticComponent, type PropsWithoutRef, type RefAttributes } from 'react';
import {
  Badge as DigDirBadge,
  type BadgeProps as DigDirBadgeProps,
  BadgePosition as DigDirBadgePosition,
  type BadgePositionProps as DigDirBadgePositionProps,
} from '@digdir/designsystemet-react';

/**
 * Badge-komponent for å vise status eller antall.
 */
export type BadgeProps = DigDirBadgeProps;
export type BadgePositionProps = DigDirBadgePositionProps;

// Inferred declarations reference private Digdir types that consumers cannot resolve (TS2742).
export const Badge: ForwardRefExoticComponent<
  PropsWithoutRef<BadgeProps> & RefAttributes<HTMLSpanElement>
> = forwardRef<HTMLSpanElement, BadgeProps>((props, ref) => {
  return <DigDirBadge ref={ref} {...props} />;
});
Badge.displayName = 'Badge';
export const BadgePosition: typeof DigDirBadgePosition = DigDirBadgePosition;
