/**
 * Extracts an element's rendered HTML for Storybook's source view, skipping decorator wrappers.
 */
export function extractRenderedHtml(canvasElement: HTMLElement) {
  const decorators = canvasElement.querySelectorAll(
    '[data-storybook-decorator]',
  );
  const elements = Array.from(decorators);
  const innerDecorator = elements[elements.length - 1];
  const html = innerDecorator?.innerHTML || canvasElement.innerHTML;
  return html;
}