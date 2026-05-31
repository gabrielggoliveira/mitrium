import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { RepositoryState } from '@/stores/repositoryStore';
import type { RecentRepository } from '@/types/git';

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(async () => null),
}));

const baseState: RepositoryState = {
  current: null,
  recents: [],
  loading: false,
  error: null,
  initialize: vi.fn(),
  open: vi.fn(),
  clone: vi.fn(),
  refresh: vi.fn(),
  forget: vi.fn(),
  close: vi.fn(),
  clearError: vi.fn(),
};

let mockState: RepositoryState = baseState;

vi.mock('@/stores/repositoryStore', () => ({
  useRepositoryStore: <T,>(selector: (state: RepositoryState) => T): T =>
    selector(mockState),
}));

import { WelcomeScreen } from './WelcomeScreen';

function setState(overrides: Partial<RepositoryState>): void {
  mockState = { ...baseState, ...overrides };
}

describe('WelcomeScreen', () => {
  it('renders the open and clone actions', () => {
    setState({});
    render(<WelcomeScreen />);
    expect(
      screen.getByRole('button', { name: /open repository/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /clone repository/i }),
    ).toBeInTheDocument();
  });

  it('shows an empty state when there are no recents', () => {
    setState({ recents: [] });
    render(<WelcomeScreen />);
    expect(screen.getByText(/no recent repositories yet/i)).toBeInTheDocument();
  });

  it('lists recent repositories', () => {
    const recents: RecentRepository[] = [
      { path: '/home/user/alpha', name: 'alpha', lastOpened: Date.now() },
      { path: '/home/user/beta', name: 'beta', lastOpened: Date.now() },
    ];
    setState({ recents });
    render(<WelcomeScreen />);
    expect(screen.getByText('alpha')).toBeInTheDocument();
    expect(screen.getByText('beta')).toBeInTheDocument();
    expect(screen.getByText('/home/user/alpha')).toBeInTheDocument();
  });

  it('renders the error banner when present', () => {
    setState({ error: 'something went wrong' });
    render(<WelcomeScreen />);
    expect(screen.getByText('something went wrong')).toBeInTheDocument();
  });
});
