import { describe, expect, it } from 'vitest';

import { errorMessage, isAppError } from './tauri';

describe('isAppError', () => {
  it('accepts a well-formed backend error', () => {
    expect(isAppError({ kind: 'notFound', message: 'missing' })).toBe(true);
  });

  it('rejects unknown error kinds', () => {
    expect(isAppError({ kind: 'banana', message: 'x' })).toBe(false);
  });

  it('rejects non-objects and null', () => {
    expect(isAppError(null)).toBe(false);
    expect(isAppError('oops')).toBe(false);
    expect(isAppError(42)).toBe(false);
  });

  it('rejects objects missing a message', () => {
    expect(isAppError({ kind: 'git' })).toBe(false);
  });
});

describe('errorMessage', () => {
  it('extracts the message from a backend error', () => {
    expect(errorMessage({ kind: 'network', message: 'offline' })).toBe(
      'offline',
    );
  });

  it('reads the message of a native Error', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
  });

  it('stringifies anything else', () => {
    expect(errorMessage('plain string')).toBe('plain string');
    expect(errorMessage(123)).toBe('123');
  });
});
