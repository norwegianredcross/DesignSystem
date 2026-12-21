import { AvatarStack as DigdirAvatarStack } from '@digdir/designsystemet-react';

export type { AvatarStackProps } from '@digdir/designsystemet-react';

/**
 * Digdirs `AvatarStack` viser flere avatarer samlet i én rad. Legg hver avatar i en egen `<li>` med en
 * ledetekst, hold listen kort og avslutt med et antall for resten.
 */
export const AvatarStack: typeof DigdirAvatarStack = DigdirAvatarStack;

/**
 * @deprecated AvatarStack is stable since Designsystemet 1.24. Use `AvatarStack`.
 */
export const EXPERIMENTAL_AvatarStack: typeof DigdirAvatarStack = DigdirAvatarStack;
