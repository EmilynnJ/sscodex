import type { AppUser } from '../types';

export function assertRole(user: Pick<AppUser, 'id' | 'role'> | undefined, role: AppUser['role']): boolean {
  return user?.role === role;
}

export function assertParticipant(
  user: Pick<AppUser, 'id' | 'role'> | undefined,
  reading: Pick<{ clientId: number; readerId: number }, 'clientId' | 'readerId'>
): boolean {
  if (!user) return false;
  return user.id === reading.clientId || user.id === reading.readerId;
}
