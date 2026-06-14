import { describe, expect, it } from 'vitest';
import { assertParticipant, assertRole } from './access';

describe('access helpers', () => {
  it('allows only the reading participants to access a session', () => {
    expect(assertParticipant({ id: 1, role: 'client' }, { clientId: 1, readerId: 2 })).toBe(true);
    expect(assertParticipant({ id: 2, role: 'reader' }, { clientId: 1, readerId: 2 })).toBe(true);
    expect(assertParticipant({ id: 3, role: 'client' }, { clientId: 1, readerId: 2 })).toBe(false);
  });

  it('checks internal database roles instead of Auth0 metadata', () => {
    expect(assertRole({ id: 9, role: 'admin' }, 'admin')).toBe(true);
    expect(assertRole({ id: 9, role: 'reader' }, 'admin')).toBe(false);
  });
});
