import {
  List as DigDirList,
} from '@digdir/designsystemet-react';
import {
  ListItem as DigDirListItem,
  type ListItemProps as DigDirListItemProps,
  ListOrdered as DigDirListOrdered,
  type ListOrderedProps as DigDirListOrderedProps,
  ListUnordered as DigDirListUnordered,
  type ListUnorderedProps as DigDirListUnorderedProps,
} from '@digdir/designsystemet-react';

/**
 * List-komponent for punktlister (ul) og nummererte lister (ol).
 */
// Without explicit typeof, the declaration bundler can emit component values as types (TS2749).
export const List: typeof DigDirList = DigDirList;

// Server components need named imports because they cannot access List.* across the client boundary.
export type ListItemProps = DigDirListItemProps;
export const ListItem: typeof DigDirListItem = DigDirListItem;
export type ListOrderedProps = DigDirListOrderedProps;
export const ListOrdered: typeof DigDirListOrdered = DigDirListOrdered;
export type ListUnorderedProps = DigDirListUnorderedProps;
export const ListUnordered: typeof DigDirListUnordered = DigDirListUnordered;
