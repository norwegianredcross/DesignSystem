import {
  Details as DigDirDetails,
  type DetailsProps as DigDirDetailsProps,
} from '@digdir/designsystemet-react';
import {
  DetailsContent as DigDirDetailsContent,
  type DetailsContentProps as DigDirDetailsContentProps,
  DetailsSummary as DigDirDetailsSummary,
  type DetailsSummaryProps as DigDirDetailsSummaryProps,
} from '@digdir/designsystemet-react';
import './details.css';

/**
 * Details-komponent for å vise/skjule innhold.
 */
export type DetailsProps = DigDirDetailsProps;
// Without explicit typeof, the declaration bundler can emit component values as types (TS2749).
export const Details: typeof DigDirDetails = DigDirDetails;

// Server components need named imports because they cannot access Details.* across the client boundary.
export type DetailsContentProps = DigDirDetailsContentProps;
export const DetailsContent: typeof DigDirDetailsContent = DigDirDetailsContent;
export type DetailsSummaryProps = DigDirDetailsSummaryProps;
export const DetailsSummary: typeof DigDirDetailsSummary = DigDirDetailsSummary;
