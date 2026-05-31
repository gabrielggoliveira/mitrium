import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { StatusState } from '@/stores/statusStore';
import type { StatusEntry, WorkingStatus } from '@/types/git';

const baseState: StatusState = {
  status: { staged: [], unstaged: [] },
  message: '',
  selected: null,
  loading: false,
  committing: false,
  error: null,
  load: vi.fn(async () => undefined),
  setMessage: vi.fn(),
  select: vi.fn(),
  stage: vi.fn(async () => undefined),
  unstage: vi.fn(async () => undefined),
  stageAll: vi.fn(async () => undefined),
  unstageAll: vi.fn(async () => undefined),
  commit: vi.fn(async () => true),
};

let mockState: StatusState = baseState;

vi.mock('@/stores/statusStore', () => ({
  useStatusStore: <T,>(selector: (state: StatusState) => T): T =>
    selector(mockState),
}));

import { StagingPanel } from './StagingPanel';

function entry(overrides: Partial<StatusEntry>): StatusEntry {
  return {
    path: 'file.txt',
    oldPath: null,
    status: 'modified',
    isUntracked: false,
    ...overrides,
  };
}

function setState(overrides: Partial<StatusState>): void {
  mockState = { ...baseState, ...overrides };
}

describe('StagingPanel', () => {
  it('shows unstaged and staged counts', () => {
    const status: WorkingStatus = {
      unstaged: [entry({ path: 'a.txt' })],
      staged: [entry({ path: 'b.txt' })],
    };
    setState({ status });
    render(<StagingPanel />);
    expect(screen.getByText('Unstaged (1)')).toBeInTheDocument();
    expect(screen.getByText('Staged (1)')).toBeInTheDocument();
    expect(screen.getByText('a.txt')).toBeInTheDocument();
    expect(screen.getByText('b.txt')).toBeInTheDocument();
  });

  it('disables commit when there are no staged changes', () => {
    setState({
      status: { staged: [], unstaged: [entry({})] },
      message: 'feat: x',
    });
    render(<StagingPanel />);
    expect(screen.getByRole('button', { name: 'Commit' })).toBeDisabled();
  });

  it('enables commit when staged changes and a message exist', () => {
    setState({
      status: { staged: [entry({})], unstaged: [] },
      message: 'feat: x',
    });
    render(<StagingPanel />);
    expect(screen.getByRole('button', { name: 'Commit' })).toBeEnabled();
  });

  it('stages a file when the stage button is clicked', () => {
    const stage = vi.fn(async () => undefined);
    setState({
      status: { staged: [], unstaged: [entry({ path: 'x.ts' })] },
      stage,
    });
    render(<StagingPanel />);
    fireEvent.click(screen.getByRole('button', { name: /stage x\.ts/i }));
    expect(stage).toHaveBeenCalledWith('x.ts');
  });
});
