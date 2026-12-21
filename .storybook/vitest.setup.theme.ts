import { beforeAll, beforeEach } from 'vitest';
import { setProjectAnnotations } from '@storybook/react-vite';
import * as projectAnnotations from './preview';
import * as a11yAnnotations from '@storybook/addon-a11y/preview';

const scheme = import.meta.env.VITE_RK_TEST_COLOR_SCHEME;
const color = import.meta.env.VITE_RK_TEST_COLOR;

// The theme decorator reads globals after beforeEach. Its defaults would override
// the test theme if only the attributes on <html> were set.
const themeOverrides =
  scheme || color
    ? { initialGlobals: { ...(scheme ? { mode: scheme } : {}), ...(color ? { brand: color } : {}) } }
    : {};

const project = setProjectAnnotations([a11yAnnotations, projectAnnotations, themeOverrides]);

beforeAll(project.beforeAll);

// Storybook leaves <html> intact between tests. Set the theme before the decorator's first effect.
beforeEach(() => {
  if (scheme) document.documentElement.setAttribute('data-color-scheme', scheme);
  if (color) document.documentElement.setAttribute('data-color', color);
});
