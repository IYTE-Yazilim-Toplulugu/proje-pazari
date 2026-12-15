import { refreshSessionAction } from '../refresh';
import { loginAction } from '../actions';
import { auth } from '@/lib/api';

jest.mock('@/lib/env', () => ({ env: { NEXT_PUBLIC_API_BASE_URL: 'http://localhost:8080' } }));
process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost:8080';
jest.mock('@/lib/api', () => ({ auth: { login: jest.fn() } }));

const store = { get: jest.fn(), set: jest.fn(), delete: jest.fn() };
jest.mock('next/headers', () => ({ cookies: async () => store }));

const tokens = { code: 0, data: { accessToken: 'new-access', refreshToken: 'new-refresh' } };

describe('refreshSessionAction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    store.get.mockImplementation((key: string) => (key === 'refreshToken' ? { value: 'old-refresh' } : undefined));
  });

  it('sends the httpOnly refresh cookie in the body and stores the rotated tokens', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => tokens });

    await expect(refreshSessionAction()).resolves.toEqual({ accessToken: 'new-access' });

    const [url, options] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/v1/auth/refresh');
    expect(url).not.toContain('refreshToken=');
    expect(JSON.parse(options.body)).toEqual({ refreshToken: 'old-refresh' });
    expect(store.set).toHaveBeenCalledWith('authToken', 'new-access', expect.objectContaining({ httpOnly: false }));
    expect(store.set).toHaveBeenCalledWith('refreshToken', 'new-refresh', expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }));
  });

  it.each([
    ['the backend rejects the token', { ok: false, json: async () => ({}) }],
    ['the response has no tokens', { ok: true, json: async () => ({ code: 0, data: { accessToken: 'a' } }) }],
  ])('clears both cookies and returns null when %s', async (_label, response) => {
    global.fetch = jest.fn().mockResolvedValue(response);

    await expect(refreshSessionAction()).resolves.toBeNull();

    expect(store.set).not.toHaveBeenCalled();
    expect(store.delete).toHaveBeenCalledWith('authToken');
    expect(store.delete).toHaveBeenCalledWith('refreshToken');
  });

  it('does not call the backend without a refresh cookie', async () => {
    store.get.mockReturnValue(undefined);
    global.fetch = jest.fn();

    await expect(refreshSessionAction()).resolves.toBeNull();

    expect(global.fetch).not.toHaveBeenCalled();
    expect(store.delete).toHaveBeenCalledWith('refreshToken');
  });

  it('clears the session when the backend is unreachable', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error('down'));

    await expect(refreshSessionAction()).resolves.toBeNull();

    expect(store.delete).toHaveBeenCalledWith('refreshToken');
    error.mockRestore();
  });
});

describe('loginAction', () => {
  it('stores the refresh token in an httpOnly cookie', async () => {
    jest.mocked(auth.login).mockResolvedValue(tokens as never);

    await expect(loginAction({ email: 'a@std.iyte.edu.tr', password: 'x' })).resolves.toEqual({ success: true });

    expect(store.set).toHaveBeenCalledWith('refreshToken', 'new-refresh', expect.objectContaining({ httpOnly: true }));
    expect(store.set).toHaveBeenCalledWith('authToken', 'new-access', expect.objectContaining({ httpOnly: false }));
  });
});
