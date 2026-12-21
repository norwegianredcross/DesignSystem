import { forwardRef } from 'react';
import {
  Avatar as DigDirAvatar,
  type AvatarProps as DigDirAvatarProps,
} from '@digdir/designsystemet-react';


/**
 * Wraps Digdir's Avatar to show a profile picture or initials.
 */
export type AvatarProps = DigDirAvatarProps;


export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>((props, ref) => {
  return <DigDirAvatar ref={ref} {...props} />;
});

Avatar.displayName = 'Avatar';