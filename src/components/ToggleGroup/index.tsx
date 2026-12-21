import {
  ToggleGroup as DigDirToggleGroup,
  type ToggleGroupProps as DigDirToggleGroupProps,
} from '@digdir/designsystemet-react';
import {
  ToggleGroupItem as DigDirToggleGroupItem,
  type ToggleGroupItemProps as DigDirToggleGroupItemProps,
} from '@digdir/designsystemet-react';

/**
 * ToggleGroup-komponent for å velge mellom flere alternativer.
 * Underkomponenter er tilgjengelige via ToggleGroup.*
 */
export type ToggleGroupProps = DigDirToggleGroupProps;
export const ToggleGroup: typeof DigDirToggleGroup = DigDirToggleGroup;

// Server components cannot access `ToggleGroup.Item` across the client boundary.
export type ToggleGroupItemProps = DigDirToggleGroupItemProps;
export const ToggleGroupItem: typeof DigDirToggleGroupItem = DigDirToggleGroupItem;
