import {
  ToggleGroup as DigDirToggleGroup,
  type ToggleGroupProps as DigDirToggleGroupProps,
} from '@digdir/designsystemet-react';
import {
  ToggleGroupItem as DigDirToggleGroupItem,
  type ToggleGroupItemProps as DigDirToggleGroupItemProps,
} from '@digdir/designsystemet-react';

/**
 * Lets users choose between options. ToggleGroup.* exposes the subcomponents.
 */
export type ToggleGroupProps = DigDirToggleGroupProps;
export const ToggleGroup: typeof DigDirToggleGroup = DigDirToggleGroup;

// Server components cannot access `ToggleGroup.Item` across the client boundary.
export type ToggleGroupItemProps = DigDirToggleGroupItemProps;
export const ToggleGroupItem: typeof DigDirToggleGroupItem = DigDirToggleGroupItem;
