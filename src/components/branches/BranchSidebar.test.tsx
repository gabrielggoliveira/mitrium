import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { BranchState } from '@/stores/branchStore';
import type { BranchInfo } from '@/types/git';

const baseState: BranchState = {
  branches: [],
  loading: false,
  error: null,
  load: vi.fn(),
  create: vi.fn(),
  rename: vi.fn(),
  remove: vi.fn(),
  checkout: vi.fn(),
};

let mockState: BranchState = baseState;

vi.mock('@/stores/branchStore', () => ({
  useBranchStore: <T,>(selector: (state: BranchState) => T): T =>
    selector(mockState),
}));

import { BranchSidebar } from './BranchSidebar';

function branch(overrides: Partial<BranchInfo>): BranchInfo {
  return {
    name: 'main',
    fullName: 'refs/heads/main',
    isHead: false,
    isRemote: false,
    upstream: null,
    ahead: 0,
    behind: 0,
    targetId: 'abc',
    ...overrides,
  };
}

describe('BranchSidebar', () => {
  it('renders local and remote sections', () => {
    mockState = {
      ...baseState,
      branches: [
        branch({ name: 'main', isHead: true }),
        branch({
          name: 'origin/main',
          fullName: 'refs/remotes/origin/main',
          isRemote: true,
        }),
      ],
    };
    render(<BranchSidebar />);
    expect(screen.getByText('Local')).toBeInTheDocument();
    expect(screen.getByText('Remote')).toBeInTheDocument();
    expect(screen.getByText('main')).toBeInTheDocument();
    expect(screen.getByText('origin/main')).toBeInTheDocument();
  });

  it('exposes a create-branch action', () => {
    mockState = { ...baseState, branches: [branch({ isHead: true })] };
    render(<BranchSidebar />);
    expect(
      screen.getByRole('button', { name: /create branch/i }),
    ).toBeInTheDocument();
  });

  it('shows the error banner when present', () => {
    mockState = { ...baseState, error: 'branch failed' };
    render(<BranchSidebar />);
    expect(screen.getByText('branch failed')).toBeInTheDocument();
  });

  it('does not offer delete for remote branches', () => {
    mockState = {
      ...baseState,
      branches: [
        branch({
          name: 'origin/feature',
          fullName: 'refs/remotes/origin/feature',
          isRemote: true,
        }),
      ],
    };
    render(<BranchSidebar />);
    expect(
      screen.queryByRole('button', { name: /delete origin\/feature/i }),
    ).not.toBeInTheDocument();
  });
});
