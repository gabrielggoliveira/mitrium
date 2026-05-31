import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RefLabel } from '@/types/git';

import { RefBadge } from './RefBadge';

function label(overrides: Partial<RefLabel>): RefLabel {
  return { name: 'main', kind: 'localBranch', isHead: false, ...overrides };
}

describe('RefBadge', () => {
  it('renders the reference name', () => {
    render(<RefBadge label={label({ name: 'feature/x' })} />);
    expect(screen.getByText('feature/x')).toBeInTheDocument();
  });

  it('renders tag references', () => {
    render(<RefBadge label={label({ name: 'v1.0', kind: 'tag' })} />);
    expect(screen.getByText('v1.0')).toBeInTheDocument();
  });

  it('applies the HEAD ring styling when current', () => {
    const { container } = render(
      <RefBadge label={label({ name: 'main', isHead: true })} />,
    );
    expect(container.firstChild).toHaveClass('ring-success');
  });
});
