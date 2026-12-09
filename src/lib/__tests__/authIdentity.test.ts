import { describe, expect, it } from 'vitest';
import { getDisplayUsername, resolveUsernameToAuthEmail } from '../authIdentity';

describe('username-based authentication mapping', () => {
  it('resolves strict student and professor usernames case-insensitively', () => {
    expect(resolveUsernameToAuthEmail('yamini')).toBe('yamini@psychology.internal');
    expect(resolveUsernameToAuthEmail('  Yamini  ')).toBe('yamini@psychology.internal');
    expect(resolveUsernameToAuthEmail('g2r2')).toBe('professor@psychology.internal');
    expect(resolveUsernameToAuthEmail('  G2R2  ')).toBe('professor@psychology.internal');
  });

  it('rejects any third username, old professor alias, blank input, or raw email address', () => {
    expect(resolveUsernameToAuthEmail('')).toBeNull();
    expect(resolveUsernameToAuthEmail('professor')).toBeNull();
    expect(resolveUsernameToAuthEmail('admin')).toBeNull();
    expect(resolveUsernameToAuthEmail('yamini@gmail.com')).toBeNull();
    expect(resolveUsernameToAuthEmail('yamini@psychology.internal')).toBeNull();
  });

  it('formats display usernames cleanly without exposing internal email domains', () => {
    expect(
      getDisplayUsername({ role_code: 'student', email: 'yamini@psychology.internal' })
    ).toBe('@yamini');
    expect(
      getDisplayUsername({ role_code: 'professor', email: 'professor@psychology.internal' })
    ).toBe('@g2r2');
  });
});
