import { forwardRef, type ForwardRefExoticComponent, type PropsWithoutRef, type RefAttributes } from 'react';
import {
  Badge as DigDirBadge,
  type BadgeProps as DigDirBadgeProps,
  BadgePosition as DigDirBadgePosition,
  type BadgePositionProps as DigDirBadgePositionProps,
} from '@digdir/designsystemet-react';

/**
 * Shows a status or count.
 */
export type BadgeProps = DigDirBadgeProps;
export type BadgePositionProps = DigDirBadgePositionProps;

// Keep the published Badge signature tied to Digdir's public BadgeProps type.
export const Badge: ForwardRefExoticComponent<
  PropsWithoutRef<BadgeProps> & RefAttributes<HTMLSpanElement>
> = forwardRef<HTMLSpanElement, BadgeProps>((props, ref) => {
  return <DigDirBadge ref={ref} {...props} />;
});
Badge.displayName = 'Badge';
export const BadgePosition: typeof DigDirBadgePosition = DigDirBadgePosition;
