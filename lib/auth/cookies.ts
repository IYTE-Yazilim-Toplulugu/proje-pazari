/** Session cookie names and attributes, shared by the server actions that set them. */
export const AUTH_TOKEN_KEY = 'authToken';
export const REFRESH_TOKEN_KEY = 'refreshToken';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const base = {
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MAX_AGE,
    path: '/',
    sameSite: 'lax' as const,
};

// Readable by the client API layer, which sends it as the Authorization header.
export const accessTokenCookie = { ...base, httpOnly: false };

// Never readable from JavaScript: only server actions send it to the backend (#116).
export const refreshTokenCookie = { ...base, httpOnly: true };
