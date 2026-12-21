import type { Decorator } from '@storybook/react';

/**
 * Applies custom styles in Storybook using the 'customStyles' parameter.
 */
export const customStylesDecorator: Decorator = (Story, context) => {
  const customStyles = context.parameters?.customStyles;
  
  return (
    <div data-storybook-decorator style={customStyles}>
      <Story />
    </div>
  );
};