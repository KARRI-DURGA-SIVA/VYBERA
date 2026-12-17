// Build target helpers. The Play Store app bundles the site (served from https://localhost
// inside the WebView), so it uses hash routes and needs a public URL for links people share.
export const IS_NATIVE = import.meta.env.VITE_ROUTER === 'hash';

// URL that opens a route inside this app/site (used e.g. as the PayU return address).
export const appUrl = (path) => (IS_NATIVE ? `${window.location.origin}/index.html#${path}` : `${window.location.origin}${path}`);

// URL for links shared with other people (must be a real website, not the app's local origin).
export const publicUrl = (path = '') => `${import.meta.env.VITE_PUBLIC_URL || window.location.origin}${path}`;

// Partners portal builds. PORTAL_TYPE lets creator and staff run as completely
// separate Vercel projects while still sharing this source tree.
export const IS_PORTAL = import.meta.env.VITE_PORTAL === '1';
export const PORTAL_TYPE = import.meta.env.VITE_PORTAL_TYPE || (IS_PORTAL ? 'combined' : 'public');
export const IS_CREATOR_PORTAL = PORTAL_TYPE === 'creator';
export const IS_STAFF_PORTAL = PORTAL_TYPE === 'staff';
const staffPortalUrl = String(import.meta.env.VITE_STAFF_PORTAL_URL || '').replace(/\/$/, '');
export const STAFF_LOGIN = IS_CREATOR_PORTAL && staffPortalUrl
  ? `${staffPortalUrl}/staff/login`
  : IS_PORTAL ? '/staff/login' : '/login?as=staff';
