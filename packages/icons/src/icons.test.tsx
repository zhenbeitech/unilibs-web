// @vitest-environment jsdom
import { createRef } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as icons from './index';

afterEach(cleanup);

describe('semantic icons', () => {
  it('renders every named export as an inline decorative SVG with shared defaults', () => {
    for (const [name, Icon] of Object.entries(icons)) {
      const { container, unmount } = render(<Icon />);
      const svg = container.querySelector('svg')!;
      expect(svg.dataset.iconName).toBe(name.slice(0, -4));
      expect(svg.getAttribute('width')).toBe('1em');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
      expect(svg.getAttribute('stroke-width')).toBe('1.75');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.childElementCount).toBeGreaterThan(0);
      unmount();
    }
  });

  it('keeps labels, refs, sizing and events on the SVG for controls and tooltips', () => {
    const ref = createRef<SVGSVGElement>();
    const onClick = vi.fn();
    render(<icons.SearchIcon ref={ref} size={18} strokeWidth={2} aria-label="Search" onClick={onClick} />);
    const svg = screen.getByRole('img', { name: 'Search' });
    expect(svg).toBe(ref.current);
    expect(svg.style.display).toBe('');
    expect(svg.getAttribute('height')).toBe('18');
    expect(svg.getAttribute('stroke-width')).toBe('2');
    svg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
