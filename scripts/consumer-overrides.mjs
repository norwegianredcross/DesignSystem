// Aksel 8.17.1 lacks compiled icons. npm matches overrides against requested ranges,
// so keep the replacement open to other compatible 8.x versions.
export const consumerOverrides = {
  '@navikt/aksel-icons@8.17.1': '^8.16.1 <8.17.1 || ^8.17.2',
};
