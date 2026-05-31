import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { FileChange } from '@/types/git';

import { FileChangeList } from './FileChangeList';

function file(overrides: Partial<FileChange>): FileChange {
  return {
    path: 'src/index.ts',
    oldPath: null,
    status: 'modified',
    insertions: 3,
    deletions: 1,
    isBinary: false,
    ...overrides,
  };
}

describe('FileChangeList', () => {
  it('renders an empty state with no files', () => {
    render(
      <FileChangeList files={[]} selectedPath={null} onSelect={vi.fn()} />,
    );
    expect(screen.getByText(/no file changes/i)).toBeInTheDocument();
  });

  it('renders file paths and stats', () => {
    render(
      <FileChangeList
        files={[file({ path: 'a.ts', insertions: 5, deletions: 2 })]}
        selectedPath={null}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('a.ts')).toBeInTheDocument();
    expect(screen.getByText('+5')).toBeInTheDocument();
    expect(screen.getByText('-2')).toBeInTheDocument();
  });

  it('marks binary files instead of showing line stats', () => {
    render(
      <FileChangeList
        files={[file({ path: 'img.png', isBinary: true })]}
        selectedPath={null}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText('binary')).toBeInTheDocument();
  });

  it('invokes onSelect with the clicked path', () => {
    const onSelect = vi.fn();
    render(
      <FileChangeList
        files={[file({ path: 'click.ts' })]}
        selectedPath={null}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByText('click.ts'));
    expect(onSelect).toHaveBeenCalledWith('click.ts');
  });
});
