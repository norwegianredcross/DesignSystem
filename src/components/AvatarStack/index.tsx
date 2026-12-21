import { AvatarStack as DigdirAvatarStack } from '@digdir/designsystemet-react';

export type { AvatarStackProps } from '@digdir/designsystemet-react';

/**
 * Digdir's `AvatarStack` shows avatars in one row. Give each avatar its own labeled `<li>`.
 * Keep the list short and end with a count of the remaining avatars.
 */
export const AvatarStack: typeof DigdirAvatarStack = DigdirAvatarStack;

/**
 * @deprecated AvatarStack is stable since Designsystemet 1.24. Use `AvatarStack`.
 */
export const EXPERIMENTAL_AvatarStack: typeof DigdirAvatarStack = DigdirAvatarStack;
