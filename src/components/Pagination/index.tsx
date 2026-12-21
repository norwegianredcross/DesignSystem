import {
  Pagination as DigDirPagination,
  PaginationList as DigDirPaginationList,
  PaginationItem as DigDirPaginationItem,
  PaginationButton as DigDirPaginationButton,
  type PaginationProps as DigDirPaginationProps,
  type PaginationListProps as DigDirPaginationListProps,
  type PaginationItemProps as DigDirPaginationItemProps,
  type PaginationButtonProps as DigDirPaginationButtonProps,
  usePagination as useDigDirPagination,
} from '@digdir/designsystemet-react';

/**
 * Navigate between pages using the Pagination.List, Pagination.Item and Pagination.Button subcomponents.
 */
export type PaginationProps = DigDirPaginationProps;
export type PaginationListProps = DigDirPaginationListProps;
export type PaginationItemProps = DigDirPaginationItemProps;
export type PaginationButtonProps = DigDirPaginationButtonProps;

export const Pagination: typeof DigDirPagination = DigDirPagination;
export const PaginationList: typeof DigDirPaginationList = DigDirPaginationList;
export const PaginationItem: typeof DigDirPaginationItem = DigDirPaginationItem;
export const PaginationButton: typeof DigDirPaginationButton = DigDirPaginationButton;
export const usePagination: typeof useDigDirPagination = useDigDirPagination;

Pagination.displayName = 'Pagination';
