import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { DiffState } from '@/stores/diffStore';
import type { FileDiff } from '@/types/git';

vi.mock('@/stores/graphStore', () => ({
  useGraphStore: <T,>(selector: (s: { selectedId: string | null }) => T): T =>
    selector({ selectedId: 'commit-1' }),
}));

vi.mock('@/stores/commitStore', () => ({
  useCommitStore: <T,>(
    selector: (s: { selectedPath: string | null }) => T,
  ): T => selector({ selectedPath: 'a.txt' }),
}));

const baseState: DiffState = {
  diff: null,
  loading: false,
  error: null,
  load: vi.fn(async () => undefined),
  loadWorking: vi.fn(async () => undefined),
};

let mockState: DiffState = baseState;

vi.mock('@/stores/diffStore', () => ({
  useDiffStore: <T,>(selector: (state: DiffState) => T): T =>
    selector(mockState),
}));

import { DiffViewer } from './DiffViewer';

const sampleDiff: FileDiff = {
  path: 'a.txt',
  oldPath: null,
  status: 'modified',
  isBinary: false,
  hunks: [
    {
      header: '@@ -1,2 +1,2 @@',
      lines: [
        { kind: 'context', content: 'one', oldLineno: 1, newLineno: 1 },
        { kind: 'deletion', content: 'two', oldLineno: 2, newLineno: null },
        { kind: 'addition', content: 'TWO', oldLineno: null, newLineno: 2 },
      ],
    },
  ],
};

describe('DiffViewer', () => {
  it('prompts to select a file when no diff is loaded', () => {
    mockState = { ...baseState, diff: null };
    render(<DiffViewer />);
    expect(
      screen.getByText(/select a file to view its diff/i),
    ).toBeInTheDocument();
  });

  it('renders hunk header and diff lines', () => {
    mockState = { ...baseState, diff: sampleDiff };
    render(<DiffViewer />);
    expect(screen.getByText('@@ -1,2 +1,2 @@')).toBeInTheDocument();
    expect(screen.getByText('one')).toBeInTheDocument();
    expect(screen.getByText('two')).toBeInTheDocument();
    expect(screen.getByText('TWO')).toBeInTheDocument();
  });

  it('shows a binary notice for binary files', () => {
    mockState = {
      ...baseState,
      diff: { ...sampleDiff, isBinary: true, hunks: [] },
    };
    render(<DiffViewer />);
    expect(screen.getByText(/binary file/i)).toBeInTheDocument();
  });

  it('renders an error message', () => {
    mockState = { ...baseState, error: 'diff failed' };
    render(<DiffViewer />);
    expect(screen.getByText('diff failed')).toBeInTheDocument();
  });
});
