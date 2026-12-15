/**
 * Builds the Content-Security-Policy for one response. Scripts are allowed only with the
 * per-request nonce ('strict-dynamic' lets those scripts load Next.js chunks); no
 * 'unsafe-inline' or 'unsafe-eval' for scripts outside development.
 */
export function buildCsp(nonce: string, options: { dev: boolean; apiOrigin?: string; filesOrigin?: string }): string {
    const external = [options.apiOrigin, options.filesOrigin].filter(Boolean).join(' ');
    const directives = [
        "default-src 'self'",
        // React's dev tooling evaluates code; production never needs eval.
        `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${options.dev ? " 'unsafe-eval'" : ''}`,
        // React style attributes and libraries (sonner, next/font) inject inline styles; a nonce
        // cannot cover style attributes, so styles keep 'unsafe-inline' (scripts do not).
        "style-src 'self' 'unsafe-inline'",
        `img-src 'self' data: blob: ${external}`.trim(),
        "font-src 'self'",
        `connect-src 'self' ${external}`.trim(),
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
    ];
    // Only when the site is served over TLS; locally (http API) it would break every API call.
    if (!options.dev && options.apiOrigin?.startsWith('https:')) directives.push('upgrade-insecure-requests');
    return directives.join('; ');
}

/** Origin (scheme://host[:port]) of a URL, or undefined when it is missing or invalid. */
export function originOf(url: string | undefined): string | undefined {
    if (!url) return undefined;
    try {
        return new URL(url).origin;
    } catch {
        return undefined;
    }
}
