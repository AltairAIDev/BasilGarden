// Usernames are the only thing players see. Firebase Auth needs an email, so each
// username maps to a made-up address on a reserved domain that never receives mail.
// Shared by the app and scripts/admin.mjs: change both sides together if you edit it.
export const USERNAME_DOMAIN = 'users.basilgarden.invalid';
export const USERNAME_RE = /^[a-z0-9_]{3,16}$/;
export const USERNAME_HINT = '3 to 16 characters: lowercase letters, numbers or _';

export const normalizeUsername = u => String(u || '').trim().toLowerCase();
export const toEmail = u => `${normalizeUsername(u)}@${USERNAME_DOMAIN}`;
export const isValidUsername = u => USERNAME_RE.test(normalizeUsername(u));
