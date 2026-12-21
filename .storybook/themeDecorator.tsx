import React, { useEffect } from 'react';
import type { Decorator } from '@storybook/react-vite';

export const themeDecorator: Decorator = (Story, context) => {
  const { brand, mode } = context.globals;

  const storyRoot = document.getElementById('storybook-root'); 
  const rootElement = storyRoot || document.documentElement;

  useEffect(() => {
    rootElement.setAttribute('data-color', brand || 'primary-color-red');
    rootElement.setAttribute('data-color-scheme', mode || 'light');

  }, [brand, mode, rootElement]); 

  return <Story {...context} />;
};
