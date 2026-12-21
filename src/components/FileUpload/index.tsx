import { EXPERIMENTAL_FileUpload as DigdirFileUpload } from '@digdir/designsystemet-react';

export type { FileUploadProps } from '@digdir/designsystemet-react';

/**
 * Digdir's experimental upload area wraps a labeled native file input and keeps Digdir's styling.
 * The app displays selected files, uploads them and handles server-side validation.
 * @experimental
 */
export const EXPERIMENTAL_FileUpload: typeof DigdirFileUpload = DigdirFileUpload;
