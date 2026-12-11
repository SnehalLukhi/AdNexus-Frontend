/**
 * TEMPORARY dashboard preview / demo mode.
 *
 * Enabled ONLY when the build is made with REACT_APP_PREVIEW_MODE=true. In this AdNexus-Frontend preview repo
 * that is set by the Vercel build commands in vercel.json / frontend/vercel.json — nowhere else (plain
 * `npm run build`, `npm start` and the Dockerfile leave it off). When on:
 *   - the Sign In page is skipped and "/" opens the Dashboard as a built-in demo user;
 *   - every API call is answered locally by the mock layer (src/mocks/mockApi.js), so no request reaches the
 *     backend, no real token is ever sent, and no real account data can be shown;
 *   - streaming AI endpoints are blocked (they would otherwise call the backend directly).
 *
 * When the variable is absent or anything other than "true" (the default, and what production must use),
 * nothing here has any effect and the normal login / authentication flow runs unchanged.
 *
 * CRA inlines REACT_APP_* at build time, so changing the variable requires a rebuild / redeploy.
 */
export const PREVIEW_MODE = process.env.REACT_APP_PREVIEW_MODE === 'true';
