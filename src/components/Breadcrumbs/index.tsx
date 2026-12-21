import {
  Breadcrumbs as DigDirBreadcrumbs,
  BreadcrumbsProps as DigDirBreadcrumbsProps,
  BreadcrumbsList as DigDirBreadcrumbsList,
  BreadcrumbsItem as DigDirBreadcrumbsItem,
  BreadcrumbsLink as DigDirBreadcrumbsLink,
} from '@digdir/designsystemet-react';

/**
 * Exports the main component and subcomponents for a breadcrumb trail.
 */
export type BreadcrumbsProps = DigDirBreadcrumbsProps;

export const Breadcrumbs: typeof DigDirBreadcrumbs = DigDirBreadcrumbs;
export const BreadcrumbsList: typeof DigDirBreadcrumbsList = DigDirBreadcrumbsList;
export const BreadcrumbsItem: typeof DigDirBreadcrumbsItem = DigDirBreadcrumbsItem;
export const BreadcrumbsLink: typeof DigDirBreadcrumbsLink = DigDirBreadcrumbsLink;
