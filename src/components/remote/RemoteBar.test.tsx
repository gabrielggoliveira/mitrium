import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { RemoteState } from '@/stores/remoteStore';

const baseState: RemoteState = {
  remotes: ['origin'],
  selectedRemote: 'origin',
  running: null,
  progress: null,
  message: null,
  error: null,
  init: vi.fn(async () => undefined),
  dispose: vi.fn(),
  selectRemote: vi.fn(),
  fetch: vi.fn(async () => undefined),
  pull: vi.fn(async () => undefined),
  push: vi.fn(async () => undefined),
};

let mockState: RemoteState = baseState;

vi.mock('@/stores/remoteStore', () => ({
  useRemoteStore: <T,>(selector: (state: RemoteState) => T): T =>
    selector(mockState),
}));

import { RemoteBar } from './RemoteBar';

function setState(overrides: Partial<RemoteState>): void {
  mockState = { ...baseState, ...overrides };
}

describe('RemoteBar', () => {
  it('shows a no-remotes message when there are none', () => {
    setState({ remotes: [], selectedRemote: null });
    render(<RemoteBar />);
    expect(screen.getByText(/no remotes/i)).toBeInTheDocument();
  });

  it('renders fetch, pull and push actions', () => {
    setState({});
    render(<RemoteBar />);
    expect(screen.getByRole('button', { name: /fetch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pull/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /push/i })).toBeInTheDocument();
  });

  it('invokes fetch when the fetch button is clicked', () => {
    const fetch = vi.fn(async () => undefined);
    setState({ fetch });
    render(<RemoteBar />);
    fireEvent.click(screen.getByRole('button', { name: /fetch/i }));
    expect(fetch).toHaveBeenCalled();
  });

  it('shows progress while an operation is running', () => {
    setState({
      running: 'fetch',
      progress: {
        operation: 'fetch',
        phase: 'Receiving objects',
        received: 5,
        total: 10,
        bytes: 1000,
      },
    });
    render(<RemoteBar />);
    expect(screen.getByText(/receiving objects 5\/10/i)).toBeInTheDocument();
  });

  it('disables actions while busy', () => {
    setState({ running: 'push' });
    render(<RemoteBar />);
    expect(screen.getByRole('button', { name: /push/i })).toBeDisabled();
  });
});
