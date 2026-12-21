import type { Profile } from './types';

/** Fetch and type-check the public profile response. */
export async function fetchProfile(signal?: AbortSignal): Promise<Profile> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:8000';
  const response = await fetch(`${baseUrl}/api/profile`, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Profile request failed (${response.status})`);
  return await response.json() as Profile;
}
