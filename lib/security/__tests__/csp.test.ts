import { buildCsp, originOf } from '../csp';

describe('buildCsp', () => {
  const prod = buildCsp('abc', { dev: false, apiOrigin: 'https://api.example.com', filesOrigin: 'https://files.example.com' });
  const directive = (csp: string, name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `));

  it('allows scripts only with the nonce in production', () => {
    expect(directive(prod, 'script-src')).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(prod).not.toContain("'unsafe-eval'");
    expect(directive(prod, 'script-src')).not.toContain("'unsafe-inline'");
  });

  it('allows the API and file origins for images and requests', () => {
    expect(directive(prod, 'img-src')).toBe("img-src 'self' data: blob: https://api.example.com https://files.example.com");
    expect(directive(prod, 'connect-src')).toBe("connect-src 'self' https://api.example.com https://files.example.com");
  });

  it('keeps framing, plugins and form targets locked down', () => {
    expect(prod).toContain("frame-ancestors 'self'");
    expect(prod).toContain("object-src 'none'");
    expect(prod).toContain("form-action 'self'");
    expect(prod).toContain('upgrade-insecure-requests');
  });

  it("adds 'unsafe-eval' only in development", () => {
    const dev = buildCsp('abc', { dev: true });
    expect(directive(dev, 'script-src')).toContain("'unsafe-eval'");
    expect(dev).not.toContain('upgrade-insecure-requests');
    expect(directive(dev, 'connect-src')).toBe("connect-src 'self'");
  });

  it('upgrades insecure requests only when the API is served over https', () => {
    expect(buildCsp('abc', { dev: false, apiOrigin: 'http://localhost:8080' })).not.toContain('upgrade-insecure-requests');
  });
});

describe('originOf', () => {
  it.each([
    ['https://api.example.com/api/v1', 'https://api.example.com'],
    ['http://localhost:8080', 'http://localhost:8080'],
    ['', undefined],
    [undefined, undefined],
    ['not a url', undefined],
  ])('%s -> %s', (url, origin) => {
    expect(originOf(url)).toBe(origin);
  });
});
