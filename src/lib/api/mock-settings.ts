// Mock settings, blocking, reports and game requests.
import type { SharknyApi } from './index';
import { delay } from './mock-state';
import { blockedProfiles } from './mock-profiles';

let notif: Awaited<ReturnType<SharknyApi['getNotificationSettings']>> = {
  follows: { inApp: true, email: false }, likes_comments: { inApp: true, email: false }, product_news: { inApp: false, email: false },
};
let email = 'yazan@email.com';

export const settingsApi: Partial<SharknyApi> = {
  async changeEmail(e) { await delay(300); email = e; void email; },
  async changePassword() { await delay(300); },
  async getBlockedUsers() { await delay(); return blockedProfiles(); },
  async getNotificationSettings() { await delay(150); return structuredClone(notif); },
  async setNotificationSettings(s) { await delay(250); notif = structuredClone(s); },
  async deleteAccount() { await delay(400); },
  async report() { await delay(300); },
  async requestGame() { await delay(300); },
  async deleteReview(id) {
    await delay(200);
    const { reviews } = await import('./mock-data');
    const i = reviews.findIndex((r) => r.id === id);
    if (i >= 0) reviews.splice(i, 1);
  },
};
