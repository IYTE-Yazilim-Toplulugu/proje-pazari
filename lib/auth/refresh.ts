'use server';
import { cookies } from 'next/headers';

import { TokenResponseSchema } from '@/lib/models/Api';
import {
    AUTH_TOKEN_KEY,
    REFRESH_TOKEN_KEY,
    accessTokenCookie,
    refreshTokenCookie,
} from './cookies';

/**
 * Exchanges the httpOnly refresh-token cookie for new tokens. Runs on the server so the refresh
 * token never reaches browser JavaScript. Returns the new access token, or null after clearing
 * both cookies when the session can no longer be refreshed.
 */
export async function refreshSessionAction(): Promise<{ accessToken: string } | null> {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(REFRESH_TOKEN_KEY)?.value;

    try {
        if (refreshToken) {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/auth/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refreshToken }),
                cache: 'no-store',
            });
            const parsed = TokenResponseSchema.safeParse(
                response.ok ? await response.json() : null
            );
            if (parsed.success && parsed.data.data) {
                const { accessToken, refreshToken: rotated } = parsed.data.data;
                cookieStore.set(AUTH_TOKEN_KEY, accessToken, accessTokenCookie);
                cookieStore.set(REFRESH_TOKEN_KEY, rotated, refreshTokenCookie);
                return { accessToken };
            }
        }
    } catch (error: unknown) {
        console.error('Token refresh failed:', error instanceof Error ? error.message : error);
    }

    cookieStore.delete(AUTH_TOKEN_KEY);
    cookieStore.delete(REFRESH_TOKEN_KEY);
    return null;
}
