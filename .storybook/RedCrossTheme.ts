import { create } from 'storybook/theming';

export default create({
  base: 'light',

  fontBase: '"Source Sans 3", sans-serif',
  fontCode: 'monospace',

  brandTitle: 'Røde Kors Designsystem',
  brandUrl: 'https://www.rodekors.no',
  brandImage: 'logo-red-cross.svg',
  brandTarget: '_self',

  colorPrimary: '#242424',
  colorSecondary: '#C8102E',

  appBg: '#f4f4f4',
  appContentBg: '#FFFFFF',
  appPreviewBg: '#FFFFFF',
  appBorderColor: '#D9D9D9',
  appBorderRadius: 4,

  textColor: '#242424',
  textInverseColor: '#FFFFFF',

  barTextColor: '#555555',
  barSelectedColor: '#C8102E',
  barBg: '#FFFFFF',

  inputBg: '#FFFFFF',
  inputBorder: '#BDBDBD',
  inputTextColor: '#242424',
  inputBorderRadius: 4,
});