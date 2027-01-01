import type { SharknyApi } from './index';
import { delay, demoProfile, library } from './mock-state';

const KEY = 'sharkny-mock-signed-out';
let out: boolean | null = null;
/** Mock session: signed in as the demo user by default; remembered across reloads only for "signed out". */
export function isSignedOut() {
  if (out === null) {
    try { out = typeof window !== 'undefined' && window.localStorage.getItem(KEY) === '1'; } catch { out = false; }
  }
  return out;
}
function setOut(v: boolean) {
  out = v;
  try { if (v) window.localStorage.setItem(KEY, '1'); else window.localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export const authApi: Partial<SharknyApi> = {
  async getSession() {
    await delay();
    return isSignedOut() ? null : { userId: demoProfile.id, profile: demoProfile };
  },
  async signIn({ identifier, password }) {
    await delay(500);
    if (!identifier.trim() || password === 'wrong') throw new Error('Wrong email or password.');
    setOut(false);
  },
  async signInWithProvider() {
    await delay(500);
    setOut(false);
  },
  async signUp({ email, username }) {
    await delay(600);
    if (email.toLowerCase().startsWith('taken@')) throw new Error('That email already has an account.');
    library.clear();
    Object.assign(demoProfile, { username, displayName: username, bio: '', tags: [], platforms: [], avatarUrl: null, bannerUrl: null, onboarded: false });
    setOut(false);
  },
  async signOut() {
    await delay(200);
    setOut(true);
  },
};
