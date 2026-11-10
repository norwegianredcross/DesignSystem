import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { GraphicElement } from '../../src/components/GraphicElement';

export function renderGraphicElements() {
  return renderToString(
    h(
      'div',
      null,
      h(GraphicElement, { id: 'solid', shape: 'corner' }),
      h(GraphicElement, { id: 'outline', shape: 'bar', variant: 'outline' }),
      h(GraphicElement, { id: 'iso', shape: 'square', variant: 'isometric' })
    )
  );
}
