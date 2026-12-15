import { NextResponse, type NextRequest } from 'next/server';

import { buildCsp, originOf } from './lib/security/csp';

/** Adds a per-request nonce-based Content-Security-Policy (Next.js applies the nonce to its scripts). */
export function proxy(request: NextRequest) {
    const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
    const csp = buildCsp(nonce, {
        dev: process.env.NODE_ENV === 'development',
        apiOrigin: originOf(process.env.NEXT_PUBLIC_API_BASE_URL),
        filesOrigin: originOf(process.env.NEXT_PUBLIC_FILES_ORIGIN),
    });

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-nonce', nonce);
    requestHeaders.set('Content-Security-Policy', csp);

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set('Content-Security-Policy', csp);
    return response;
}

export const config = {
    matcher: [
        {
            // Pages only: static assets and image optimisation need no per-request policy.
            source: '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|webmanifest|txt|xml)$).*)',
            missing: [
                { type: 'header', key: 'next-router-prefetch' },
                { type: 'header', key: 'purpose', value: 'prefetch' },
            ],
        },
    ],
};
