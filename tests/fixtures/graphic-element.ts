import { createElement as h } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { GraphicElement } from '../../src/components/GraphicElement';

export function graphicElements() {
  return h(
    'div',
    null,
    h(GraphicElement, { id: 'solid', shape: 'corner' }),
    h(GraphicElement, { id: 'outline', shape: 'bar', variant: 'outline' }),
    h(GraphicElement, { id: 'iso', shape: 'square', variant: 'isometric' }),
    h(GraphicElement, { id: 'custom', className: 'custom', shape: 'square', variant: 'isometric' })
  );
}

export function hydrateGraphicElements() {
  hydrateRoot(document.getElementById('root')!, graphicElements());
}
