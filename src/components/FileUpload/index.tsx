import { EXPERIMENTAL_FileUpload as DigdirFileUpload } from '@digdir/designsystemet-react';

export type { FileUploadProps } from '@digdir/designsystemet-react';

/**
 * Eksperimentell filopplasting fra Digdir: en flate rundt et native filfelt med ledetekst.
 * Bruker Digdirs utseende uendret. Visning av valgte filer, opplasting og validering på serveren
 * håndterer appen selv.
 * @experimental
 */
export const EXPERIMENTAL_FileUpload: typeof DigdirFileUpload = DigdirFileUpload;
