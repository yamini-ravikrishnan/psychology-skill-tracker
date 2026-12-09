import type { Profile, RoleCode } from '../types/database';

export type AuthorisedUsername = 'yamini' | 'g2r2';

export const AUTHORISED_USERNAME_EMAILS: Record<AuthorisedUsername, string> = {
  yamini: 'yamini@psychology.internal',
  g2r2: 'professor@psychology.internal',
};

export const ROLE_TO_USERNAME: Record<RoleCode, AuthorisedUsername> = {
  student: 'yamini',
  professor: 'g2r2',
};

/**
 * Resolves a login username strictly to one of the two authorised internal auth identifiers.
 * Rejects any other username or raw email format without querying the backend.
 */
export function resolveUsernameToAuthEmail(username: string): string | null {
  const normalized = username.trim().toLowerCase();
  if (normalized === 'yamini') return AUTHORISED_USERNAME_EMAILS.yamini;
  if (normalized === 'g2r2') return AUTHORISED_USERNAME_EMAILS.g2r2;
  return null;
}

export function getDisplayUsername(profile: Pick<Profile, 'role_code' | 'email'> | null | undefined): string {
  if (!profile) return '';
  if (profile.role_code === 'student') return `@${ROLE_TO_USERNAME.student}`;
  if (profile.role_code === 'professor') return `@${ROLE_TO_USERNAME.professor}`;
  return profile.email;
}
